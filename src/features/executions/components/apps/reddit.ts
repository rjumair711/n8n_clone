import { NonRetriableError } from "inngest";
import type { NodeExecutor, WorkflowContext } from "@/features/executions/types";
import { renderTemplate } from "../../lib/templates";
import { loadCredentialSecret } from "../../lib/integration";

// The Reddit node: read posts and comments to find people asking for what
// a business offers. Read-only, through the customer's own Reddit app
// ("script" or "web app" at reddit.com/prefs/apps) with app-only OAuth
// (client credentials). Each customer is responsible for Reddit's API terms.

type RedditData = {
  variableName?: string;
  credentialId?: string;
  operation?: string;
  [key: string]: string | undefined;
};

const LABEL = "Reddit";
const TOKEN_URL = "https://www.reddit.com/api/v1/access_token";
const API = "https://oauth.reddit.com";
export const REDDIT_OPERATIONS = ["search_posts", "new_posts", "get_post"];
export const REDDIT_SORTS = ["new", "relevance", "top", "hot", "comments"];
export const REDDIT_TIMES = ["hour", "day", "week", "month", "year", "all"];
const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const REQUEST_TIMEOUT_MS = 20_000;

const fail = (message: string) => new NonRetriableError(`${LABEL} node: ${message}`);

/** "client_id:client_secret:reddit_username": the app, and who made it (Reddit wants that in the User-Agent). */
export const readRedditCredential = (secret: string) => {
  const [clientId = "", clientSecret = "", username = ""] = secret.trim().split(":").map((part) => part.trim());
  if (!clientId || !clientSecret || !/^[A-Za-z0-9_-]{3,20}$/.test(username.replace(/^\/?u\//, ""))) {
    throw fail('the credential must look like "client_id:client_secret:your_reddit_username"');
  }
  return { clientId, clientSecret, username: username.replace(/^\/?u\//, "") };
};

// Reddit asks for a unique User-Agent naming the app and its owner
export const redditUserAgent = (username: string) => `web:rxj-workflows:1.0 (by /u/${username})`;

const subredditOf = (value: string) => value.trim().replace(/^\/?r\//i, "").replace(/\/+$/, "");

export type RedditRequest = { path: string; query: Record<string, string>; newerThanMinutes: number };

/** The request for each operation. Pure: nothing is sent here. */
export const buildRedditRequest = (data: RedditData, context: WorkflowContext = {}): RedditRequest => {
  const field = (name: string) => renderTemplate(data[name], context).trim();
  const operation = data.operation || "search_posts";
  if (!REDDIT_OPERATIONS.includes(operation)) throw fail(`Unsupported operation "${operation}"`);

  const count = Math.floor(Number(field("limit")));
  const limit = String(Number.isFinite(count) && count >= 1 ? Math.min(count, MAX_LIMIT) : DEFAULT_LIMIT);
  const minutesValue = Math.floor(Number(field("newerThanMinutes")));
  const newerThanMinutes = Number.isFinite(minutesValue) && minutesValue > 0 ? minutesValue : 0;

  const subreddit = subredditOf(field("subreddit"));
  if (subreddit && !/^[A-Za-z0-9_]{2,21}(\+[A-Za-z0-9_]{2,21})*$/.test(subreddit)) {
    throw fail(`"${subreddit}" is not a subreddit name (r/smallbusiness, or several as smallbusiness+entrepreneur)`);
  }

  if (operation === "search_posts") {
    const q = field("query");
    if (!q) throw fail("Search is required");
    if (q.length > 512) throw fail("Search is longer than 512 characters");
    const sort = field("sort") || "new";
    if (!REDDIT_SORTS.includes(sort)) throw fail(`Sort must be ${REDDIT_SORTS.join(", ")}`);
    const t = field("time") || "week";
    if (!REDDIT_TIMES.includes(t)) throw fail(`Time must be ${REDDIT_TIMES.join(", ")}`);
    return {
      path: subreddit ? `/r/${subreddit}/search` : "/search",
      query: { q, sort, t, limit, ...(subreddit ? { restrict_sr: "1" } : {}), type: "link", raw_json: "1" },
      newerThanMinutes,
    };
  }

  if (operation === "new_posts") {
    if (!subreddit) throw fail("Subreddit is required");
    return { path: `/r/${subreddit}/new`, query: { limit, raw_json: "1" }, newerThanMinutes };
  }

  // get_post: by id, t3_ id or address
  const value = field("postId");
  const id = value.match(/comments\/([a-z0-9]{4,10})/i)?.[1] ?? value.replace(/^t3_/, "");
  if (!/^[a-z0-9]{4,10}$/i.test(id)) throw fail("Post ID must be the post's id (1abc2de) or its address");
  return { path: `/comments/${id}`, query: { limit, sort: "new", raw_json: "1" }, newerThanMinutes: 0 };
};

/** A post as the node gives it. */
export const shapePost = (post: any) => ({
  id: String(post?.id ?? ""),
  title: String(post?.title ?? ""),
  text: String(post?.selftext ?? ""),
  author: String(post?.author ?? ""),
  subreddit: String(post?.subreddit ?? ""),
  url: post?.permalink ? `https://www.reddit.com${post.permalink}` : "",
  link: String(post?.url ?? ""),
  score: Number(post?.score ?? 0),
  comments: Number(post?.num_comments ?? 0),
  createdAt: post?.created_utc ? new Date(Number(post.created_utc) * 1000).toISOString() : null,
  nsfw: post?.over_18 === true,
});

const shapeComment = (comment: any) => ({
  id: String(comment?.id ?? ""),
  author: String(comment?.author ?? ""),
  text: String(comment?.body ?? ""),
  score: Number(comment?.score ?? 0),
  url: comment?.permalink ? `https://www.reddit.com${comment.permalink}` : "",
  createdAt: comment?.created_utc ? new Date(Number(comment.created_utc) * 1000).toISOString() : null,
});

/** The posts of a listing, newest filter applied; removed and NSFW posts left out. */
export const readListing = (listing: any, newerThanMinutes: number, now = Date.now()) => {
  const since = newerThanMinutes ? now - newerThanMinutes * 60_000 : 0;
  return (Array.isArray(listing?.data?.children) ? listing.data.children : [])
    .filter((child: any) => child?.kind === "t3")
    .map((child: any) => child.data)
    .filter((post: any) => post && post.removed_by_category == null && post.author !== "[deleted]" && post.over_18 !== true)
    .filter((post: any) => !since || Number(post.created_utc ?? 0) * 1000 >= since)
    .map(shapePost);
};

const redditFetch = async (url: string, init: RequestInit) => {
  try {
    return await fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (error: any) {
    throw fail(error?.name === "TimeoutError" ? "Reddit did not answer in time" : "Reddit could not be reached");
  }
};

/**
 * Searches Reddit, lists a subreddit's new posts, or reads a post with its comments.
 */
export const redditExecutor: NodeExecutor<RedditData> = async ({ data, nodeId, userId, context, step }) => {
  const variableName = data.variableName?.trim() || "reddit";
  const operation = data.operation || "search_posts";

  // Every check of the fields comes before the credential is read
  const request = buildRedditRequest(data, context);

  const credential = readRedditCredential(
    await loadCredentialSecret({ step, stepId: `reddit-${nodeId}-get-credential`, credentialId: data.credentialId, userId, label: LABEL })
  );
  const userAgent = redditUserAgent(credential.username);

  const result = await step.run(`reddit-${nodeId}-${operation}`, async () => {
    // App-only access: read-only, an hour long, asked for on each run
    const tokenResponse = await redditFetch(TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${credential.clientId}:${credential.clientSecret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": userAgent,
      },
      body: new URLSearchParams({ grant_type: "client_credentials" }),
    });
    const token = (await tokenResponse.json().catch(() => ({}))) as any;
    if (!tokenResponse.ok || typeof token.access_token !== "string") {
      throw fail(
        tokenResponse.status === 401
          ? "Reddit refused the app's client id or secret. Check the credential (reddit.com/prefs/apps)."
          : `Reddit did not give access (${token.error || tokenResponse.status})`
      );
    }

    const url = new URL(`${API}${request.path}`);
    for (const [name, value] of Object.entries(request.query)) url.searchParams.set(name, value);
    const response = await redditFetch(url.toString(), {
      headers: { Authorization: `Bearer ${token.access_token}`, "User-Agent": userAgent },
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw fail(
        response.status === 429
          ? "Reddit's rate limit was reached (about 100 requests a minute per app). Run less often."
          : response.status === 403 || response.status === 404
            ? "the subreddit is private, banned or does not exist"
            : `Reddit API error [${response.status}]`
      );
    }

    if (operation === "get_post") {
      const [postListing, commentListing] = Array.isArray(payload) ? payload : [];
      const post = postListing?.data?.children?.[0]?.data;
      if (!post) throw fail("the post was not found");
      const comments = (commentListing?.data?.children ?? [])
        .filter((child: any) => child?.kind === "t1" && child.data?.author !== "[deleted]")
        .map((child: any) => shapeComment(child.data));
      return { post: shapePost(post), comments, count: comments.length };
    }

    const items = readListing(payload, request.newerThanMinutes);
    return { items, count: items.length };
  });

  return { ...context, [variableName]: result };
};
