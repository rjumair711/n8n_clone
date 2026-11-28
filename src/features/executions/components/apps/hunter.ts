import { NonRetriableError } from "inngest";
import type { NodeExecutor, WorkflowContext } from "@/features/executions/types";
import { renderTemplate } from "../../lib/templates";
import { loadCredentialSecret } from "../../lib/integration";

// The Hunter.io node: the published email addresses of a company, a
// person's email from their name and the company's domain, and whether an
// address delivers. Hunter's API v2 with the customer's API key, sent in a
// header so it is never part of an address. Every lookup uses credits.

type HunterData = {
  variableName?: string;
  credentialId?: string;
  operation?: string;
  [key: string]: string | undefined;
};

const LABEL = "Hunter.io";
const API = "https://api.hunter.io/v2";
export const HUNTER_OPERATIONS = ["domain_search", "email_finder", "email_verifier", "account"];
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;
const REQUEST_TIMEOUT_MS = 30_000;

const fail = (message: string) => new NonRetriableError(`${LABEL} node: ${message}`);

/** A domain from a domain, a web address or an email address. */
export const readDomain = (value: string) => {
  const text = value.trim().toLowerCase();
  const domain = text.includes("@")
    ? text.split("@").pop()!
    : text.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0];
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) throw fail(`"${value.trim()}" is not a domain (example.com)`);
  return domain;
};

export type HunterRequest = { path: string; query: Record<string, string> };

/** The request for each operation. Pure: nothing is sent here. */
export const buildHunterRequest = (data: HunterData, context: WorkflowContext): HunterRequest => {
  const field = (name: string) => renderTemplate(data[name], context).trim();
  const operation = data.operation || "domain_search";
  if (!HUNTER_OPERATIONS.includes(operation)) throw fail(`Unsupported operation "${operation}"`);

  if (operation === "account") return { path: "/account", query: {} };

  if (operation === "email_verifier") {
    const email = field("email").toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail("Email must be an email address");
    return { path: "/email-verifier", query: { email } };
  }

  const domainText = field("domain");
  const company = field("company");

  if (operation === "email_finder") {
    const first = field("firstName");
    const last = field("lastName");
    const full = field("fullName");
    if (!domainText && !company) throw fail("Domain or Company is required");
    if (!(first && last) && !full) throw fail("First Name and Last Name, or Full Name, are required");
    return {
      path: "/email-finder",
      query: {
        ...(domainText ? { domain: readDomain(domainText) } : { company }),
        ...(first && last ? { first_name: first, last_name: last } : { full_name: full }),
      },
    };
  }

  // domain_search
  if (!domainText && !company) throw fail("Domain or Company is required");
  const count = Math.floor(Number(field("limit")));
  const limit = Number.isFinite(count) && count >= 1 ? Math.min(count, MAX_LIMIT) : DEFAULT_LIMIT;
  const type = field("emailType");
  if (type && type !== "all" && !["personal", "generic"].includes(type)) throw fail("Type must be personal or generic");
  return {
    path: "/domain-search",
    query: {
      ...(domainText ? { domain: readDomain(domainText) } : { company }),
      limit: String(limit),
      ...(type && type !== "all" ? { type } : {}),
      ...(field("department") ? { department: field("department").toLowerCase() } : {}),
    },
  };
};

/** What the node gives for each operation, from Hunter's answer. */
export const shapeHunterResult = (operation: string, payload: any) => {
  const data = payload?.data ?? {};

  if (operation === "domain_search") {
    const emails = (Array.isArray(data.emails) ? data.emails : []).map((email: any) => ({
      email: String(email?.value ?? ""),
      type: String(email?.type ?? ""),
      confidence: Number(email?.confidence ?? 0),
      firstName: email?.first_name ?? null,
      lastName: email?.last_name ?? null,
      position: email?.position ?? null,
      department: email?.department ?? null,
      linkedin: email?.linkedin ?? null,
      verified: email?.verification?.status ?? null,
    }));
    return {
      domain: String(data.domain ?? ""),
      organization: data.organization ?? null,
      pattern: data.pattern ?? null,
      emails,
      count: emails.length,
      total: Number(payload?.meta?.results ?? emails.length),
    };
  }

  if (operation === "email_finder") {
    return {
      email: data.email ?? null,
      found: !!data.email,
      score: Number(data.score ?? 0),
      firstName: data.first_name ?? null,
      lastName: data.last_name ?? null,
      position: data.position ?? null,
      domain: data.domain ?? null,
      verified: data.verification?.status ?? null,
    };
  }

  if (operation === "email_verifier") {
    // status: valid, invalid, accept_all, webmail, disposable, unknown
    return {
      email: String(data.email ?? ""),
      status: String(data.status ?? ""),
      result: String(data.result ?? ""),
      score: Number(data.score ?? 0),
      deliverable: data.status === "valid",
      disposable: data.disposable === true,
      webmail: data.webmail === true,
    };
  }

  // account
  const searches = data.requests?.searches ?? {};
  const verifications = data.requests?.verifications ?? {};
  return {
    plan: data.plan_name ?? null,
    resetDate: data.reset_date ?? null,
    searchesUsed: Number(searches.used ?? 0),
    searchesAvailable: Number(searches.available ?? 0),
    verificationsUsed: Number(verifications.used ?? 0),
    verificationsAvailable: Number(verifications.available ?? 0),
  };
};

const describeHunterError = (status: number, payload: any) => {
  const details = String(payload?.errors?.[0]?.details ?? payload?.errors?.[0]?.id ?? "");
  if (status === 401) return "Hunter refused the API key. Check the credential.";
  if (status === 429) return `${details || "too many requests or no credits left"}. Hunter's monthly searches or verifications may be used up.`;
  if (status === 451) return "Hunter will not process this person's data (they asked to be removed).";
  return `Hunter API error [${status}]${details ? `: ${details}` : ""}`;
};

/**
 * Domain Search, Email Finder, Email Verifier and the account's credits.
 */
export const hunterExecutor: NodeExecutor<HunterData> = async ({ data, nodeId, userId, context, step }) => {
  const variableName = data.variableName?.trim() || "hunter";
  const operation = data.operation || "domain_search";

  // Every check of the fields comes before the credential is read
  const request = buildHunterRequest(data, context);

  const key = (
    await loadCredentialSecret({ step, stepId: `hunter-${nodeId}-get-credential`, credentialId: data.credentialId, userId, label: LABEL })
  ).trim();

  const result = await step.run(`hunter-${nodeId}-${operation}`, async () => {
    const url = new URL(`${API}${request.path}`);
    for (const [name, value] of Object.entries(request.query)) url.searchParams.set(name, value);

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        headers: { "X-API-KEY": key, Accept: "application/json" },
        redirect: "error",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error: any) {
      throw fail(error?.name === "TimeoutError" ? "Hunter did not answer in time" : "Hunter could not be reached");
    }
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw fail(describeHunterError(response.status, payload));
    return shapeHunterResult(operation, payload);
  });

  return { ...context, [variableName]: result };
};
