"use client";

import { CredentialType } from "@prisma/client";
import { AppWindow, AudioLines, PencilRuler, Rss, Volume2 } from "lucide-react";
import {
  AUDIO_PROVIDERS,
  DEFAULT_VOICE,
  SPEECH_FORMATS,
} from "../../lib/audio-options";
import {
  DEFAULT_REPLY_TYPE,
  INSTAGRAM_CONNECTIONS,
  INSTAGRAM_MAX_CAPTION,
  INSTAGRAM_MAX_TEXT,
  INSTAGRAM_REPLY_TYPES,
  MESSENGER_MAX_TEXT,
  MESSENGER_REPLY_TYPES,
} from "../../lib/meta-options";
import { META_TRIGGER_ON } from "@/lib/meta-messaging";
import {
  SHOPIFY_EVENTS,
  WOOCOMMERCE_EVENTS,
  eventLabel,
} from "../../lib/store-options";
import { createIntegrationNode } from "../integration-node";
import type { IntegrationConfig, IntegrationField } from "../integration-dialog";
import {
  ALLOW_QUERY_EXPRESSIONS_LABEL,
  QUERY_EXPRESSION_WARNING,
  hasQueryExpressions,
} from "../../lib/sql-expressions";

const operationLabel = (config: IntegrationConfig, value?: string) =>
  config.operations?.find((option) => option.value === value)?.label;

// =========================================================================
// EDIT FIELDS
// =========================================================================
export const editFieldsConfig: IntegrationConfig = {
  label: "Edit Fields",
  description:
    "Set, keep, remove and rename the fields of an object. After a list node it reshapes every item, like a map.",
  logo: PencilRuler,
  defaultVariableName: "fields",
  hint: "The result is at {{json <name>}}, and its fields at {{<name>.fieldName}}. Values support {{variables}}; inside a list use {{item.name}} or {{ $json.name }}.",
  fields: [
    {
      name: "assignments",
      label: "Fields To Set",
      type: "textarea",
      placeholder:
        "fullName = {{item.firstName}} {{item.lastName}}\ntotal (number) = {{ $json.price * $json.quantity }}\npaid (boolean) = true\naddress.city = Lahore",
      description:
        "One per line, as name = value. Add a type in brackets for number, boolean or json; a dot in the name makes a nested field.",
    },
    {
      name: "include",
      label: "Include Other Input Fields",
      type: "select",
      defaultValue: "all",
      required: true,
      options: [
        { value: "all", label: "All" },
        { value: "none", label: "None (only the fields set above)" },
        { value: "selected", label: "Only the fields listed below" },
        { value: "except", label: "All except the fields listed below" },
      ],
    },
    {
      name: "fieldList",
      label: "Fields To Keep Or Remove",
      placeholder: "id, email, address.city",
      description: "Comma-separated. Used by the last two Include options.",
    },
    {
      name: "renames",
      label: "Fields To Rename",
      type: "textarea",
      placeholder: "first_name = firstName\nmail = email",
      description: "One per line, as oldName = newName.",
    },
    {
      name: "inputPath",
      label: "Input Object",
      placeholder: "myApiCall.httpResponse.data",
      description:
        "The object to start from. Leave empty to use the current item of a list, or to start with an empty object.",
    },
  ],
};

export const EditFieldsNode = createIntegrationNode(editFieldsConfig, (data) => {
  const count = (data.assignments || "").split(/\r?\n/).filter((line) => line.trim()).length;

  return count ? `Set ${count} field${count === 1 ? "" : "s"}` : "Reshape fields";
});

// =========================================================================
// TWILIO
// =========================================================================
export const twilioConfig: IntegrationConfig = {
  label: "Twilio",
  description: "Send SMS and WhatsApp messages with Twilio.",
  logo: "/logos/twilio.svg",
  credentialType: CredentialType.TWILIO,
  credentialLabel: "Twilio Credential",
  defaultVariableName: "twilio",
  operations: [
    { value: "send_sms", label: "Send SMS" },
    { value: "send_whatsapp", label: "Send WhatsApp Message" },
  ],
  fields: [
    {
      name: "from",
      label: "From",
      placeholder: "+15551234567",
      description:
        "One of your Twilio numbers, with country code. For WhatsApp, your Twilio WhatsApp sender.",
      required: true,
    },
    {
      name: "to",
      label: "To",
      placeholder: "+923001234567",
      description: "The recipient's number with country code.",
      required: true,
    },
    {
      name: "message",
      label: "Message",
      type: "textarea",
      placeholder: "Hi {{webhook.body.name}}, your order is on its way.",
      required: true,
    },
    {
      name: "mediaUrl",
      label: "Media URL",
      placeholder: "https://example.com/receipt.png",
      description: "A public link to an image or file to attach.",
    },
  ],
};

export const TwilioNode = createIntegrationNode(twilioConfig, (data) =>
  data.to ? `To: ${data.to}` : undefined
);

// =========================================================================
// JIRA
// =========================================================================
export const jiraConfig: IntegrationConfig = {
  label: "Jira",
  description: "Create, read and search issues in Jira Cloud.",
  logo: "/logos/jira.svg",
  credentialType: CredentialType.JIRA,
  credentialLabel: "Jira Credential",
  defaultVariableName: "jira",
  operations: [
    { value: "create_issue", label: "Create Issue" },
    { value: "get_issue", label: "Get Issue" },
    { value: "search_issues", label: "Search Issues (JQL)" },
    { value: "add_comment", label: "Add Comment" },
  ],
  fields: [
    {
      name: "domain",
      label: "Domain",
      placeholder: "yourcompany.atlassian.net",
      required: true,
    },
    {
      name: "projectKey",
      label: "Project Key",
      placeholder: "SUP",
      description: "The short code in front of issue numbers, as in SUP-12.",
      required: true,
      operations: ["create_issue"],
    },
    {
      name: "issueType",
      label: "Issue Type",
      placeholder: "Task",
      defaultValue: "Task",
      description: "Exactly as it is named in the project: Task, Bug, Story...",
      operations: ["create_issue"],
    },
    {
      name: "summary",
      label: "Summary",
      placeholder: "Checkout fails for {{webhook.body.email}}",
      required: true,
      operations: ["create_issue"],
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      placeholder: "What happened, and how to reproduce it.",
      operations: ["create_issue"],
    },
    {
      name: "fieldsJson",
      label: "Additional Fields",
      type: "textarea",
      placeholder: '{\n  "labels": ["from-rxj"],\n  "priority": { "name": "High" }\n}',
      description: "A JSON object in Jira's field format, merged into the issue.",
      operations: ["create_issue"],
    },
    {
      name: "issueKey",
      label: "Issue Key",
      placeholder: "SUP-12",
      required: true,
      operations: ["get_issue", "add_comment"],
    },
    {
      name: "comment",
      label: "Comment",
      type: "textarea",
      placeholder: "The customer replied: {{gmail.snippet}}",
      required: true,
      operations: ["add_comment"],
    },
    {
      name: "jql",
      label: "JQL",
      placeholder: 'project = SUP AND status = "To Do" ORDER BY created DESC',
      required: true,
      operations: ["search_issues"],
    },
    {
      name: "limit",
      label: "Limit",
      placeholder: "20",
      description: "How many issues to return (up to 100).",
      operations: ["search_issues"],
    },
  ],
};

export const JiraNode = createIntegrationNode(jiraConfig, (data) =>
  data.issueKey || data.projectKey
    ? `${operationLabel(jiraConfig, data.operation) ?? "Jira"}: ${data.issueKey || data.projectKey}`
    : undefined
);

// =========================================================================
// HUBSPOT
// =========================================================================
const contactFields = (operations: string[]): IntegrationField[] => [
  { name: "firstName", label: "First Name", placeholder: "Ali", operations },
  { name: "lastName", label: "Last Name", placeholder: "Khan", operations },
  { name: "phone", label: "Phone", placeholder: "+923001234567", operations },
];

export const hubspotConfig: IntegrationConfig = {
  label: "HubSpot",
  description: "Work with contacts and deals in HubSpot CRM.",
  logo: "/logos/hubspot.svg",
  credentialType: CredentialType.HUBSPOT,
  credentialLabel: "HubSpot Credential",
  defaultVariableName: "hubspot",
  operations: [
    { value: "create_contact", label: "Create Contact" },
    { value: "get_contact", label: "Get Contact" },
    { value: "update_contact", label: "Update Contact" },
    { value: "search_contacts", label: "Search Contacts" },
    { value: "create_deal", label: "Create Deal" },
  ],
  fields: [
    {
      name: "contactId",
      label: "Contact ID or Email",
      placeholder: "{{webhook.body.email}}",
      required: true,
      operations: ["get_contact", "update_contact"],
    },
    {
      name: "email",
      label: "Email",
      placeholder: "customer@example.com",
      required: true,
      operations: ["create_contact"],
    },
    {
      name: "email",
      label: "New Email",
      placeholder: "customer@example.com",
      operations: ["update_contact"],
    },
    ...contactFields(["create_contact", "update_contact"]),
    {
      name: "query",
      label: "Search",
      placeholder: "ali@example.com",
      description: "Matches names, emails, phone numbers and companies.",
      required: true,
      operations: ["search_contacts"],
    },
    {
      name: "limit",
      label: "Limit",
      placeholder: "10",
      operations: ["search_contacts"],
    },
    {
      name: "dealName",
      label: "Deal Name",
      placeholder: "Website redesign for {{webhook.body.company}}",
      required: true,
      operations: ["create_deal"],
    },
    {
      name: "amount",
      label: "Amount",
      placeholder: "1500",
      operations: ["create_deal"],
    },
    {
      name: "dealStage",
      label: "Deal Stage",
      placeholder: "appointmentscheduled",
      description: "The stage's internal ID from your pipeline settings.",
      operations: ["create_deal"],
    },
    {
      name: "propertiesJson",
      label: "Additional Properties",
      type: "textarea",
      placeholder: '{\n  "company": "Acme",\n  "lifecyclestage": "lead"\n}',
      description: "A JSON object of HubSpot property names and values.",
      operations: ["create_contact", "update_contact", "create_deal"],
    },
  ],
};

export const HubspotNode = createIntegrationNode(hubspotConfig);

// =========================================================================
// RESEND / SENDGRID
// =========================================================================
const emailFields: IntegrationField[] = [
  {
    name: "from",
    label: "From",
    placeholder: "Shop <orders@yourdomain.com>",
    description: "An address on a domain you verified with the service.",
    required: true,
  },
  {
    name: "to",
    label: "To",
    placeholder: "customer@example.com",
    description: "Separate several addresses with commas.",
    required: true,
  },
  {
    name: "subject",
    label: "Subject",
    placeholder: "Your order is confirmed",
    required: true,
  },
  {
    name: "emailType",
    label: "Email Type",
    type: "select",
    defaultValue: "text",
    options: [
      { value: "text", label: "Text" },
      { value: "html", label: "HTML" },
    ],
  },
  {
    name: "message",
    label: "Message",
    type: "textarea",
    placeholder: "Hi {{webhook.body.name}},\n\nThanks for your order.",
    required: true,
  },
  { name: "cc", label: "CC", placeholder: "team@example.com" },
  { name: "bcc", label: "BCC", placeholder: "archive@example.com" },
  { name: "replyTo", label: "Reply To", placeholder: "support@yourdomain.com" },
  {
      name: "attachments",
      label: "Attachments",
      placeholder: "pdf.file, report.file",
      description:
        "File variables, comma-separated: files made by PDF Generator, Convert to File, Google Drive or an HTTP Request download.",
    },
];

export const resendConfig: IntegrationConfig = {
  label: "Resend",
  description: "Send an email with the Resend API.",
  logo: "/logos/resend.svg",
  credentialType: CredentialType.RESEND,
  credentialLabel: "Resend Credential",
  defaultVariableName: "resend",
  fields: emailFields,
};

export const ResendNode = createIntegrationNode(resendConfig, (data) =>
  data.to ? `To: ${data.to}` : undefined
);

export const sendgridConfig: IntegrationConfig = {
  label: "SendGrid",
  description: "Send an email with the SendGrid API.",
  logo: "/logos/sendgrid.svg",
  credentialType: CredentialType.SENDGRID,
  credentialLabel: "SendGrid Credential",
  defaultVariableName: "sendgrid",
  fields: emailFields,
};

export const SendgridNode = createIntegrationNode(sendgridConfig, (data) =>
  data.to ? `To: ${data.to}` : undefined
);

// =========================================================================
// WEB SEARCH / READ WEB PAGE
// =========================================================================
const SEARCH_CREDENTIALS: Record<string, CredentialType> = {
  tavily: CredentialType.TAVILY,
  brave: CredentialType.BRAVE_SEARCH,
};

export const webSearchConfig: IntegrationConfig = {
  label: "Web Search",
  description:
    "Searches the web and returns titles, links and snippets. Works as a step and as an AI Agent tool.",
  logo: "/logos/web-search.svg",
  // The search provider. SearXNG is your own server and needs no credential.
  credentialTypeFor: (values) => SEARCH_CREDENTIALS[values.operation ?? "tavily"],
  credentialLabel: "API Key Credential",
  defaultVariableName: "search",
  operations: [
    { value: "tavily", label: "Tavily" },
    { value: "brave", label: "Brave Search" },
    { value: "searxng", label: "SearXNG (self-hosted)" },
  ],
  hint: 'Operation is the search provider. Results are at {{json <name>.results}}, each with title, url and snippet; connect a Split Out node with Input List <name>.results to handle them one by one. As an AI Agent tool, set Query to {{$fromAI "query" "What to search for"}}.',
  fields: [
    {
      name: "query",
      label: "Query",
      placeholder: "{{chatInput}}",
      required: true,
    },
    {
      name: "searxngUrl",
      label: "SearXNG URL",
      placeholder: "https://search.example.com",
      description:
        'The address of your SearXNG server. Its JSON output has to be on ("json" under search.formats in settings.yml). A server on a private network also has to be listed in PRIVATE_NETWORK_ALLOWLIST.',
      required: true,
      operations: ["searxng"],
    },
    {
      name: "maxResults",
      label: "Max Results",
      placeholder: "5",
      defaultValue: "5",
      description: "How many results to return, up to 20.",
    },
    {
      name: "maxCharacters",
      label: "Max Characters Per Result",
      placeholder: "500",
      defaultValue: "500",
      description:
        "Each result's snippet is cut to this length (50 to 5000). Less text costs fewer tokens when a model reads the results.",
    },
  ],
};

export const WebSearchNode = createIntegrationNode(webSearchConfig, (data) =>
  data.query ? `Search: ${data.query}` : undefined
);

const READER_CREDENTIALS: Record<string, CredentialType> = {
  jina: CredentialType.JINA_READER,
  firecrawl: CredentialType.FIRECRAWL,
};

export const readWebPageConfig: IntegrationConfig = {
  label: "Read Web Page",
  description:
    "Fetches a web page and returns its main content as clean Markdown or text, without menus, ads and scripts. Works as a step and as an AI Agent tool. Private and local addresses are blocked.",
  logo: "/logos/web-page.svg",
  credentialTypeFor: (values) => READER_CREDENTIALS[values.operation ?? "builtin"],
  credentialLabel: "API Key Credential",
  defaultVariableName: "page",
  operations: [
    { value: "builtin", label: "Built-in reader" },
    { value: "jina", label: "Jina Reader" },
    { value: "firecrawl", label: "Firecrawl" },
  ],
  hint: 'Operation is how the page is read. The built-in reader needs no account and reads the page\'s HTML; choose Jina Reader or Firecrawl for pages that build their content with JavaScript. The text is at {{<name>.content}}, with {{<name>.title}}, {{<name>.url}} and {{<name>.truncated}}. As an AI Agent tool, set URL to {{$fromAI "url" "The address of the page to read"}}.',
  fields: [
    {
      name: "url",
      label: "URL",
      placeholder: "https://example.com/article",
      required: true,
    },
    {
      name: "format",
      label: "Output",
      type: "select",
      defaultValue: "markdown",
      options: [
        { value: "markdown", label: "Markdown (headings, lists, links)" },
        { value: "text", label: "Plain text" },
      ],
    },
    {
      name: "maxCharacters",
      label: "Max Characters",
      placeholder: "8000",
      defaultValue: "8000",
      description:
        "The text is cut to this length (100 to 100000) and marked as cut. A page can be very long; less text costs fewer tokens when a model reads it.",
    },
  ],
};

export const ReadWebPageNode = createIntegrationNode(readWebPageConfig, (data) =>
  data.url ? data.url : undefined
);

// =========================================================================
// BROWSER
// =========================================================================
// A real Chrome: the server's own (self-hosted, BROWSER_CDP_URL) or a hosted
// browser from the user's Browser credential. Executor: apps/browser.ts
export const browserConfig: IntegrationConfig = {
  label: "Browser",
  description:
    "Opens a page in a real browser: reads pages that need JavaScript, takes screenshots, and clicks, types and submits forms. Private and local addresses are blocked.",
  logo: AppWindow,
  credentialType: CredentialType.BROWSER,
  credentialLabel: "Browser Credential",
  credentialOptional: true,
  credentialHelp:
    "A hosted browser (Browserless, Browserbase, Steel...). Leave empty on a self-hosted RXJ server: it has its own browser.",
  defaultVariableName: "browser",
  operations: [
    { value: "content", label: "Get Page Content" },
    { value: "screenshot", label: "Take Screenshot" },
    { value: "steps", label: "Run Steps (click, type, submit)" },
  ],
  hint: 'Get Page Content: the text is at {{<name>.content}}, with {{<name>.title}} and {{<name>.url}}. Take Screenshot: the PNG is {{<name>.file}}. Run Steps opens the URL, runs the steps in order, then returns the page\'s text like Get Page Content. As an AI Agent tool, set URL to {{$fromAI "url" "The address of the page"}}; Run Steps is a dangerous tool, because it can submit forms.',
  fields: [
    {
      name: "url",
      label: "URL",
      placeholder: "https://example.com",
      required: true,
    },
    {
      name: "steps",
      label: "Steps",
      type: "textarea",
      operations: ["steps"],
      required: true,
      placeholder:
        '[\n  {"action": "type", "selector": "#email", "text": "{{json.email}}"},\n  {"action": "click", "selector": "button[type=submit]"},\n  {"action": "waitForNavigation"}\n]',
      description:
        "A JSON list, run in order. Actions: goto (url), click (selector), type (selector, text), select (selector, value), press (key: Enter, Tab, Escape...), waitFor (selector), waitForNavigation, wait (ms, up to 10000), scroll. Selectors are CSS selectors. Up to 30 steps; {{...}} works inside the values. To let an AI Agent write the steps, make the whole field {{$fromAI \"steps\" \"The browser actions as a JSON list\"}}.",
    },
    {
      name: "waitForSelector",
      label: "Wait For Element",
      placeholder: ".product-list",
      description:
        "Optional: a CSS selector to wait for before the page is read or captured, for content that appears late.",
    },
    {
      name: "format",
      label: "Output",
      type: "select",
      defaultValue: "markdown",
      operations: ["content", "steps"],
      options: [
        { value: "markdown", label: "Markdown (headings, lists, links)" },
        { value: "text", label: "Plain text" },
      ],
    },
    {
      name: "maxCharacters",
      label: "Max Characters",
      placeholder: "8000",
      defaultValue: "8000",
      operations: ["content", "steps"],
      description:
        "The text is cut to this length (100 to 100000) and marked as cut. Less text costs fewer tokens when a model reads it.",
    },
    {
      name: "fullPage",
      label: "Full Page",
      type: "switch",
      defaultValue: "false",
      operations: ["screenshot"],
      description: "Capture the whole page, not only what fits on the screen.",
    },
    {
      name: "listElements",
      label: "List Clickable Elements",
      type: "switch",
      defaultValue: "false",
      operations: ["content", "steps"],
      description:
        "Also return the page's visible links, buttons and form fields with a CSS selector for each, as {{<name>.elements}} (up to 60). An AI Agent uses them to write Run Steps.",
    },
    {
      name: "screenshotAtEnd",
      label: "Screenshot At The End",
      type: "switch",
      defaultValue: "false",
      operations: ["steps"],
      description: "Also capture the page after the last step, as {{<name>.file}}.",
    },
    {
      name: "timeout",
      label: "Timeout (seconds)",
      placeholder: "30",
      defaultValue: "30",
      description: "The longest the whole node may take, 5 to 120 seconds.",
    },
  ],
};

export const BrowserNode = createIntegrationNode(browserConfig, (data) =>
  data.url ? data.url : undefined
);

// =========================================================================
// TRANSCRIBE AUDIO / TEXT TO SPEECH
// =========================================================================
// OpenAI uses its own credential; Groq and other OpenAI-compatible servers
// use the Chat Model API key credential
const audioCredential = (values: { operation?: string }) =>
  (values.operation ?? "openai") === "openai"
    ? CredentialType.OPENAI
    : CredentialType.OPENAI_COMPATIBLE;

const audioProviderOperations = AUDIO_PROVIDERS.map(({ value, label }) => ({ value, label }));

const audioBaseUrlField: IntegrationField = {
  name: "baseUrl",
  label: "Base URL",
  placeholder: "https://api.example.com/v1",
  description:
    "The address of an OpenAI-compatible API, without /audio/... at the end. A server on a private network also has to be listed in PRIVATE_NETWORK_ALLOWLIST.",
  required: true,
  operations: ["custom"],
};

export const transcribeAudioConfig: IntegrationConfig = {
  label: "Transcribe Audio",
  description:
    "Turns speech in an audio file into text with OpenAI Whisper, Groq Whisper, or any OpenAI-compatible /audio/transcriptions endpoint.",
  logo: AudioLines,
  credentialTypeFor: audioCredential,
  credentialLabel: "API Key Credential",
  defaultVariableName: "transcript",
  operations: audioProviderOperations,
  hint: "Operation is the provider. The text is at {{<name>.text}}. For a voice bot: Telegram Trigger or WhatsApp Trigger, then this node with File telegram.voice or whatsapp.voice, then an AI Agent whose prompt is {{<name>.text}}. OpenAI uses an OpenAI credential; Groq and other servers use a Chat Model API Key credential.",
  fields: [
    {
      name: "file",
      label: "File",
      placeholder: "telegram.voice",
      description:
        "A file variable holding audio: a voice message from the Telegram or WhatsApp trigger, a form upload, an HTTP Request download. MP3, M4A, WAV, OGG, WebM, FLAC or MP4. Leave empty inside a list of files.",
    },
    audioBaseUrlField,
    {
      name: "model",
      label: "Model",
      placeholder: "whisper-1",
      description:
        "Empty: whisper-1 on OpenAI, whisper-large-v3-turbo on Groq. Required for a custom base URL.",
    },
    {
      name: "language",
      label: "Language",
      placeholder: "ur",
      description:
        "The language that is spoken, as a code (en, ur, ar...). Optional: it is detected when left empty, and naming it makes the result more accurate.",
    },
    {
      name: "prompt",
      label: "Hint",
      placeholder: "Names: Hunza, RXJ, Umair",
      description: "Optional: names or unusual words to help with their spelling.",
    },
  ],
};

export const TranscribeAudioNode = createIntegrationNode(transcribeAudioConfig, (data) =>
  data.file ? `Transcribe ${data.file}` : undefined
);

export const textToSpeechConfig: IntegrationConfig = {
  label: "Text to Speech",
  description:
    "Turns text into spoken audio with OpenAI TTS or an OpenAI-compatible /audio/speech endpoint. The result is a file you can send with the Telegram, WhatsApp or email nodes.",
  logo: Volume2,
  credentialTypeFor: audioCredential,
  credentialLabel: "API Key Credential",
  defaultVariableName: "speech",
  operations: audioProviderOperations,
  hint: "Operation is the provider. The audio is a file at {{<name>.file}}: use <name>.file in a Telegram or WhatsApp node's File field, or in an email's Attachments. It is stored like other workflow files (same size limit, removed after the retention period).",
  fields: [
    {
      name: "text",
      label: "Text",
      type: "textarea",
      placeholder: "{{aiAgentOutput.output}}",
      description: "Up to 4096 characters.",
      required: true,
    },
    audioBaseUrlField,
    {
      name: "model",
      label: "Model",
      placeholder: "tts-1",
      description: "Empty: tts-1 on OpenAI. Required for Groq and a custom base URL.",
    },
    {
      name: "voice",
      label: "Voice",
      placeholder: DEFAULT_VOICE,
      description:
        "A voice of the model. OpenAI has alloy, echo, fable, onyx, nova and shimmer, among others. Empty: alloy.",
    },
    {
      name: "format",
      label: "Format",
      type: "select",
      defaultValue: "mp3",
      options: SPEECH_FORMATS.map(({ value, label }) => ({ value, label })),
    },
    {
      name: "fileName",
      label: "File Name",
      placeholder: "speech",
      description: "Without the extension. Empty: speech.",
    },
  ],
};

export const TextToSpeechNode = createIntegrationNode(textToSpeechConfig, (data) =>
  data.text ? "Speak text" : undefined
);

// =========================================================================
// MYSQL
// =========================================================================
export const mysqlConfig: IntegrationConfig = {
  label: "MySQL",
  description: "Run queries against a MySQL or MariaDB database.",
  logo: "/logos/mysql.svg",
  credentialType: CredentialType.MYSQL,
  credentialLabel: "MySQL Credential",
  defaultVariableName: "mysql",
  operations: [
    { value: "execute_query", label: "Execute Query" },
    { value: "select_rows", label: "Select Rows" },
    { value: "insert_row", label: "Insert Row" },
  ],
  hint: "Rows are at {{json <name>.rows}}. Connect a Split Out node with Input List <name>.rows to run the next nodes once per row.",
  fields: [
    {
      name: "query",
      label: "Query",
      type: "textarea",
      placeholder: "SELECT * FROM orders WHERE email = ? LIMIT 10",
      description:
        "Use ? for values and list them in Query Parameters, so they are never pasted into the SQL.",
      required: true,
      operations: ["execute_query"],
      warning: (value) =>
        hasQueryExpressions(value) ? QUERY_EXPRESSION_WARNING : undefined,
    },
    {
      name: "paramsJson",
      label: "Query Parameters",
      type: "textarea",
      placeholder: '["{{webhook.body.email}}"]',
      description:
        'A JSON array with one value per ? placeholder. Expressions are safe here: ["{{webhook.body.email}}", {{webhook.body.id}}].',
      operations: ["execute_query"],
    },
    {
      name: "allowQueryExpressions",
      label: ALLOW_QUERY_EXPRESSIONS_LABEL,
      type: "switch",
      defaultValue: "false",
      description:
        "Off: a query with {{ }} expressions in its text is refused when the workflow runs. Turn it on only when the values can never come from outside, such as a table name you set yourself.",
      operations: ["execute_query"],
    },
    {
      name: "table",
      label: "Table",
      placeholder: "orders",
      description: "Table name; use database.table for another database.",
      required: true,
      operations: ["select_rows", "insert_row"],
    },
    {
      name: "limit",
      label: "Limit",
      placeholder: "50",
      description: "How many rows to return (up to 500).",
      operations: ["select_rows"],
    },
    {
      name: "rowJson",
      label: "Row JSON",
      type: "textarea",
      placeholder: '{\n  "email": "{{webhook.body.email}}",\n  "total": 100\n}',
      description: "A JSON object of column names and values.",
      required: true,
      operations: ["insert_row"],
    },
  ],
};

export const MysqlNode = createIntegrationNode(mysqlConfig, (data) => {
  if (data.operation === "execute_query" || !data.operation) {
    return data.query ? `${data.query.slice(0, 40)}...` : undefined;
  }

  return data.table
    ? `${operationLabel(mysqlConfig, data.operation)}: ${data.table}`
    : undefined;
});

// =========================================================================
// TYPEFORM TRIGGER
// =========================================================================
export const typeformTriggerConfig: IntegrationConfig = {
  label: "Typeform Trigger",
  description:
    "Starts when someone submits your typeform. In Typeform open Connect > Webhooks, add the Webhook URL below, set the same Secret there and switch the webhook on. The workflow has to be active.",
  logo: "/logos/typeform.svg",
  trigger: true,
  webhookPath: "typeform",
  summary: "On form submission",
  hint: "Available variables: {{typeform.answers.<question title>}} (also by field ref), {{json typeform.answers}}, {{typeform.formId}}, {{typeform.responseId}}, {{typeform.submittedAt}} and {{json typeform.hidden}} for hidden fields.",
  fields: [
    {
      name: "secret",
      label: "Secret",
      placeholder: "any-long-random-text",
      description:
        "Type the same text into the webhook's Secret field in Typeform. Submissions that are not signed with it are rejected.",
      required: true,
    },
  ],
};

export const TypeformTriggerNode = createIntegrationNode(
  typeformTriggerConfig,
  (data) => (data.secret ? "On form submission" : "Not Configured")
);

// =========================================================================
// RSS
// =========================================================================
const RSS_ITEM_FIELDS =
  "title, link, pubDate, author, snippet, content, categories and id";

export const rssReadConfig: IntegrationConfig = {
  label: "RSS Read",
  description:
    "Reads the items of an RSS or Atom feed. The nodes connected after it run once for every item.",
  logo: Rss,
  defaultVariableName: "feed",
  hint: `Each item has ${RSS_ITEM_FIELDS}: use {{item.title}} or {{ $json.link }} in the next nodes. The whole list is at {{json <name>.items}}, and the feed's name at {{<name>.title}}.`,
  fields: [
    {
      name: "url",
      label: "Feed URL",
      placeholder: "https://example.com/feed.xml",
      description: "The address of the feed itself, not of the website.",
      required: true,
    },
    {
      name: "limit",
      label: "Limit",
      placeholder: "20",
      description: "How many of the newest items to read (up to 100).",
    },
  ],
};

export const RssReadNode = createIntegrationNode(rssReadConfig, (data) => {
  if (!data.url) return "Not Configured";

  try {
    return new URL(data.url).host;
  } catch {
    return data.url;
  }
});

export const rssFeedTriggerConfig: IntegrationConfig = {
  label: "RSS Feed Trigger",
  description:
    "Starts when a new item appears in an RSS or Atom feed. The feed is checked on a schedule while the workflow is active; items that were already in it when you activated the workflow do not start runs.",
  logo: Rss,
  trigger: true,
  summary: "On new feed item",
  hint: `Available variables: {{rss.title}}, {{rss.link}}, {{rss.pubDate}}, {{rss.author}}, {{rss.snippet}}, {{rss.content}}, {{json rss.categories}}, {{rss.id}} and {{rss.feedTitle}}. Each new item starts its own run.`,
  fields: [
    {
      name: "url",
      label: "Feed URL",
      placeholder: "https://example.com/feed.xml",
      description: "The address of the feed itself, not of the website.",
      required: true,
    },
    {
      name: "pollMinutes",
      label: "Check Every",
      type: "select",
      defaultValue: "5",
      required: true,
      options: [
        { value: "1", label: "Minute" },
        { value: "5", label: "5 minutes" },
        { value: "15", label: "15 minutes" },
        { value: "60", label: "Hour" },
        { value: "1440", label: "Day" },
      ],
    },
  ],
};

export const RssFeedTriggerNode = createIntegrationNode(
  rssFeedTriggerConfig,
  (data) => {
    if (!data.url) return "Not Configured";

    try {
      return new URL(data.url).host;
    } catch {
      return data.url;
    }
  }
);

// =========================================================================
// SALESFORCE
// =========================================================================
export const salesforceConfig: IntegrationConfig = {
  label: "Salesforce",
  description:
    "Query, create, read, update and delete records of any Salesforce object: leads, contacts, accounts, opportunities or your own.",
  logo: "/logos/salesforce.svg",
  credentialType: CredentialType.SALESFORCE,
  credentialLabel: "Salesforce Account",
  defaultVariableName: "salesforce",
  operations: [
    { value: "query", label: "Query Records (SOQL)" },
    { value: "create_record", label: "Create Record" },
    { value: "get_record", label: "Get Record" },
    { value: "update_record", label: "Update Record" },
    { value: "delete_record", label: "Delete Record" },
  ],
  hint: "Query results are at {{json <name>.records}}; connect a Split Out node with Input List <name>.records to run the next nodes once per record. Create returns the new record's ID at {{<name>.id}}.",
  fields: [
    {
      name: "query",
      label: "Query",
      type: "textarea",
      placeholder:
        "SELECT Id, Name, Email FROM Lead WHERE Email = '{{webhook.body.email}}' LIMIT 10",
      description: "Written in SOQL, Salesforce's query language.",
      required: true,
      operations: ["query"],
    },
    {
      name: "object",
      label: "Object",
      placeholder: "Lead",
      description:
        "The object's API name: Lead, Contact, Account, Opportunity, or a custom one ending in __c.",
      required: true,
      operations: ["create_record", "get_record", "update_record", "delete_record"],
    },
    {
      name: "recordId",
      label: "Record ID",
      placeholder: "00Q5g00000ABCdeEAH",
      required: true,
      operations: ["get_record", "update_record", "delete_record"],
    },
    {
      name: "fieldsJson",
      label: "Fields",
      type: "textarea",
      placeholder:
        '{\n  "LastName": "{{webhook.body.name}}",\n  "Company": "{{webhook.body.company}}",\n  "Email": "{{webhook.body.email}}"\n}',
      description: "A JSON object of field API names and values.",
      required: true,
      operations: ["create_record", "update_record"],
    },
  ],
};

export const SalesforceNode = createIntegrationNode(salesforceConfig, (data) =>
  data.operation === "query" || !data.operation
    ? data.query
      ? `${data.query.slice(0, 40)}...`
      : undefined
    : data.object
      ? `${operationLabel(salesforceConfig, data.operation)}: ${data.object}`
      : undefined
);

// =========================================================================
// SSH
// =========================================================================
export const sshConfig: IntegrationConfig = {
  label: "SSH",
  description:
    "Runs a command on your own server over SSH: restart a service, pull a deploy, run a backup. The server and login are saved in the credential.",
  logo: "/logos/ssh.svg",
  credentialType: CredentialType.SSH,
  credentialLabel: "SSH Credential",
  defaultVariableName: "ssh",
  hint: "The result has {{<name>.stdout}}, {{<name>.stderr}} and the exit code {{<name>.code}} (0 means success). Values that come from outside, such as webhook data, must be quoted: write {{shellQuote webhook.body.name}} instead of {{webhook.body.name}}, or they could be read as extra commands.",
  fields: [
    {
      name: "command",
      label: "Command",
      type: "textarea",
      placeholder: "sudo systemctl restart myapp",
      description: "One command line, as you would type it in a terminal.",
      required: true,
    },
    {
      name: "workingDirectory",
      label: "Working Directory",
      placeholder: "/var/www/myapp",
      description: "Run the command from this folder.",
    },
    {
      name: "timeout",
      label: "Timeout in seconds",
      placeholder: "30",
      description: "How long the command may run (up to 120).",
    },
    {
      name: "failOnError",
      label: "When The Command Fails",
      type: "select",
      defaultValue: "no",
      options: [
        { value: "no", label: "Continue and report the exit code" },
        { value: "yes", label: "Fail this node" },
      ],
    },
  ],
};

export const SshNode = createIntegrationNode(sshConfig, (data) =>
  data.command ? data.command.split(/\r?\n/)[0].slice(0, 40) : undefined
);

// =========================================================================
// MESSENGER / INSTAGRAM
// =========================================================================
const metaImageField = (operations: string[], description: string): IntegrationField => ({
  name: "image",
  label: "Image",
  placeholder: "https://example.com/photo.jpg or image.file",
  description,
  required: true,
  operations,
});

const META_IMAGE_HELP =
  "A public https address of the picture, or a file variable. Meta fetches a file from this app through its 15-minute download link, so the app has to be on a public https address.";

// The operations both nodes have for a comment from their trigger
const MESSAGE_OPS = ["send_message", "send_image"];
const COMMENT_OPS = ["reply_comment", "private_reply", "hide_comment"];
const commentOperations = (where: string) => [
  { value: "reply_comment", label: "Reply to Comment (public)" },
  { value: "private_reply", label: `Send Private Reply (${where} to the commenter)` },
  { value: "hide_comment", label: "Hide Comment" },
];

const commentIdField = (channel: "messenger" | "instagram"): IntegrationField => ({
  name: "commentId",
  label: "Comment ID",
  placeholder: `{{${channel}.commentId}}`,
  description: `The comment from the trigger (Trigger On: Comments on posts): {{${channel}.commentId}}.`,
  required: true,
  operations: COMMENT_OPS,
});

const PRIVATE_REPLY_HELP =
  "Send Private Reply: one message per comment, within 7 days of it. When the person answers, the conversation continues like any other (and the trigger gets their message).";

// Which events start the workflow, and which comments
const metaTriggerFilterFields = (postLabel: string, noun: string): IntegrationField[] => [
  {
    name: "triggerOn",
    label: "Trigger On",
    type: "select",
    defaultValue: "messages",
    // Not required: empty is Messages, what every trigger saved before
    // this setting existed means
    options: META_TRIGGER_ON,
    description:
      "Comments need the Webhook URL subscribed to comments in your Meta app as well (see above). Meta sends all of an app's events to one address, so one workflow gets both.",
  },
  {
    name: "keywords",
    label: "Only Comments Containing",
    placeholder: "price, info, link",
    description:
      "Comma-separated words. A comment starts the workflow only when it contains one of them as a whole word, in any case. Empty means every comment.",
    showWhen: (values) => values.triggerOn === "comments" || values.triggerOn === "both",
  },
  {
    name: "postIds",
    label: `Only On These ${postLabel}`,
    placeholder: "17900000000000000, 17900000000000001",
    description: `Comma-separated ids, as a comment's postId shows them. Empty means comments on every ${noun}.`,
    showWhen: (values) => values.triggerOn === "comments" || values.triggerOn === "both",
  },
];

const metaTriggerSummary = (data: Record<string, unknown>, onMessage: string) => {
  if (!data.appSecret) return "Not Configured";
  if (data.triggerOn === "comments") return data.keywords ? `On comment: ${data.keywords}` : "On comment";
  if (data.triggerOn === "both") return `${onMessage} or comment`;
  return onMessage;
};

// Verify token and app secret, as on the WhatsApp Trigger
const metaTriggerFields: IntegrationField[] = [
  {
    name: "verifyToken",
    label: "Verify Token",
    placeholder: "any-text-you-choose",
    description: "Type the same text into Meta's Verify Token field.",
    required: true,
  },
  {
    name: "appSecret",
    label: "App Secret",
    placeholder: "From Meta app > App settings > Basic",
    description:
      "Used to check that each message really comes from Meta. Messages are rejected without it.",
    required: true,
  },
];

export const messengerConfig: IntegrationConfig = {
  label: "Messenger",
  description:
    "Send a message to someone who wrote to your Facebook Page, or answer a comment on one of its posts: in public, with a private message, or by hiding it. A Page can only write to people who messaged it or commented first.",
  logo: "/logos/messenger.svg",
  credentialType: CredentialType.FACEBOOK_PAGE,
  credentialLabel: "Facebook Page Credential",
  defaultVariableName: "messenger",
  operations: [
    { value: "send_message", label: "Send Text Message" },
    { value: "send_image", label: "Send Image" },
    ...commentOperations("Messenger"),
  ],
  fields: [
    commentIdField("messenger"),
    {
      name: "recipientId",
      label: "Recipient ID",
      placeholder: "{{messenger.from}}",
      description:
        "The id Meta gave for this person in the Messenger Trigger. A name or phone number does not work.",
      required: true,
      operations: MESSAGE_OPS,
    },
    {
      name: "message",
      label: "Message",
      type: "textarea",
      placeholder: "Thanks for your message! {{output}}",
      description: `Up to ${MESSENGER_MAX_TEXT} characters (a public reply up to 8000). ${PRIVATE_REPLY_HELP}`,
      required: true,
      operations: ["send_message", "reply_comment", "private_reply"],
    },
    metaImageField(["send_image"], META_IMAGE_HELP),
    {
      name: "replyType",
      label: "Message Type",
      type: "select",
      defaultValue: DEFAULT_REPLY_TYPE,
      required: true,
      options: MESSENGER_REPLY_TYPES,
      description:
        "An ordinary reply only arrives within 24 hours of the person's last message. The other types are for the cases Meta allows after that, and must not be used for promotion.",
      operations: MESSAGE_OPS,
    },
    {
      name: "pageId",
      label: "Page ID",
      placeholder: "{{messenger.accountId}}",
      description: "Leave empty for the Page the credential belongs to.",
      operations: [...MESSAGE_OPS, "private_reply"],
    },
  ],
};

export const MessengerNode = createIntegrationNode(messengerConfig, (data) =>
  COMMENT_OPS.includes(data.operation as string)
    ? operationLabel(messengerConfig, data.operation as string)
    : data.recipientId
      ? `To: ${data.recipientId}`
      : undefined
);

export const messengerTriggerConfig: IntegrationConfig = {
  label: "Messenger Trigger",
  description:
    "Starts when someone messages your Facebook Page, or comments on one of its posts. Activate the workflow first. Then, in your Meta app, add the Messenger product, enter the Webhook URL below and your Verify Token, subscribe the Page to the messages and messaging_postbacks fields (and feed, for comments), and copy the App Secret here.",
  logo: "/logos/messenger.svg",
  trigger: true,
  webhookPath: "messenger",
  summary: "On message",
  hint: "Available variables: {{messenger.text}}, {{messenger.from}}, {{messenger.accountId}} (your Page), {{messenger.type}} (message, postback or comment), {{messenger.payload}} for a tapped button or quick reply, and {{json messenger.attachments}} (each with a type and a url), plus {{chatInput}} and {{sessionId}} for an AI Agent. A comment also has {{messenger.commentId}}, {{messenger.postId}}, {{messenger.fromName}} and {{messenger.parentId}} for a reply to another comment. Reply with a Messenger node: Recipient ID {{messenger.from}} for a message, Comment ID {{messenger.commentId}} for a comment.",
  fields: [...metaTriggerFilterFields("Posts", "post"), ...metaTriggerFields],
};

export const MessengerTriggerNode = createIntegrationNode(
  messengerTriggerConfig,
  (data) => metaTriggerSummary(data, "On message")
);

const instagramConnectionField: IntegrationField = {
  name: "connection",
  label: "Account Connected",
  type: "select",
  defaultValue: INSTAGRAM_CONNECTIONS[0].value,
  required: true,
  options: INSTAGRAM_CONNECTIONS,
  description:
    "How your Meta app reaches the Instagram account. It decides which credential is used.",
};

const instagramCredential = (values: { connection?: string }) =>
  values.connection === "instagram"
    ? CredentialType.INSTAGRAM
    : CredentialType.FACEBOOK_PAGE;

export const instagramConfig: IntegrationConfig = {
  label: "Instagram",
  description:
    "Send a direct message from your Instagram professional account to someone who wrote to it, or answer a comment on one of its posts or reels: in public, with a private message, or by hiding it. An account can only write to people who messaged it or commented first.",
  logo: "/logos/instagram.svg",
  credentialTypeFor: instagramCredential,
  credentialLabel: "Credential",
  defaultVariableName: "instagram",
  operations: [
    { value: "send_message", label: "Send Direct Message" },
    { value: "send_image", label: "Send Image" },
    ...commentOperations("direct message"),
  ],
  fields: [
    instagramConnectionField,
    commentIdField("instagram"),
    {
      name: "recipientId",
      label: "Recipient ID",
      placeholder: "{{instagram.from}}",
      description:
        "The id Meta gave for this person in the Instagram Trigger. A user name does not work.",
      required: true,
      operations: MESSAGE_OPS,
    },
    {
      name: "message",
      label: "Message",
      type: "textarea",
      placeholder: "Thanks for your message! {{output}}",
      description: `Up to ${INSTAGRAM_MAX_TEXT} characters (a public reply up to ${INSTAGRAM_MAX_CAPTION}). ${PRIVATE_REPLY_HELP}`,
      required: true,
      operations: ["send_message", "reply_comment", "private_reply"],
    },
    metaImageField(["send_image"], META_IMAGE_HELP),
    {
      name: "replyType",
      label: "Message Type",
      type: "select",
      defaultValue: DEFAULT_REPLY_TYPE,
      required: true,
      options: INSTAGRAM_REPLY_TYPES,
      description:
        "An ordinary reply only arrives within 24 hours of the person's last message.",
      operations: MESSAGE_OPS,
    },
    {
      name: "accountId",
      label: "Account ID",
      placeholder: "{{instagram.accountId}}",
      description:
        "Leave empty for the account (or Page) the credential belongs to.",
      operations: [...MESSAGE_OPS, "private_reply"],
    },
  ],
};

export const InstagramNode = createIntegrationNode(instagramConfig, (data) =>
  COMMENT_OPS.includes(data.operation as string)
    ? operationLabel(instagramConfig, data.operation as string)
    : data.recipientId
      ? `To: ${data.recipientId}`
      : undefined
);

export const instagramTriggerConfig: IntegrationConfig = {
  label: "Instagram Trigger",
  description:
    "Starts when your Instagram professional account receives a direct message, or a comment on one of its posts or reels. Activate the workflow first. Then, in your Meta app, open the Instagram product's webhooks, enter the Webhook URL below and your Verify Token, subscribe to the messages field (messaging_postbacks for buttons, comments for comments), and copy the App Secret here. With Instagram Login it is the Instagram app secret.",
  logo: "/logos/instagram.svg",
  trigger: true,
  webhookPath: "instagram",
  summary: "On direct message",
  hint: "Available variables: {{instagram.text}}, {{instagram.from}}, {{instagram.accountId}} (your account), {{instagram.type}} (message, postback or comment), {{instagram.payload}} for a tapped button or quick reply, and {{json instagram.attachments}} (each with a type and a url), plus {{chatInput}} and {{sessionId}} for an AI Agent. A comment also has {{instagram.commentId}}, {{instagram.postId}} (the post or reel), {{instagram.fromName}} (their user name), {{instagram.mediaType}} and {{instagram.parentId}} for a reply to another comment. Reply with an Instagram node: Recipient ID {{instagram.from}} for a message, Comment ID {{instagram.commentId}} for a comment.",
  fields: [...metaTriggerFilterFields("Posts Or Reels", "post and reel"), ...metaTriggerFields],
};

export const InstagramTriggerNode = createIntegrationNode(
  instagramTriggerConfig,
  (data) => metaTriggerSummary(data, "On direct message")
);

const IG_POST_OPS = ["instagram_photo", "instagram_reel", "instagram_carousel", "instagram_story"];
const FB_POST_OPS = ["facebook_photo", "facebook_video"];

const META_VIDEO_HELP =
  "A public https address of an MP4 or MOV video (a link that ends in .mp4 works best), or a file variable. Meta downloads it from there; a file goes through its 15-minute download link, so the app has to be on a public https address. Workflow files are at most 10 MB: put larger videos on a public address.";

export const socialPostConfig: IntegrationConfig = {
  label: "Instagram / Facebook Post",
  description:
    "Publish on your Instagram professional account (a photo, a Reel, a carousel or a Story) or your Facebook Page (a photo or a video). The post is public as soon as the node has run.",
  logo: "/logos/social-post.svg",
  credentialTypeFor: (values) =>
    FB_POST_OPS.includes(values.operation ?? "")
      ? CredentialType.FACEBOOK_PAGE
      : instagramCredential(values),
  credentialLabel: "Credential",
  defaultVariableName: "post",
  hint: "The result has {{post.id}} and {{post.url}}, the link to the post. A Reel, a video Story or a carousel with videos waits until Instagram has prepared it (up to 5 minutes; the run sleeps meanwhile). A Facebook video appears on the Page when Facebook has processed it. Fields support {{variables}}. As an AI Agent tool this node publishes what the model writes: keep Require approval on.",
  operations: [
    { value: "instagram_photo", label: "Instagram Photo Post" },
    { value: "instagram_reel", label: "Instagram Reel" },
    { value: "instagram_carousel", label: "Instagram Carousel (2 to 10 pictures or videos)" },
    { value: "instagram_story", label: "Instagram Story" },
    { value: "facebook_photo", label: "Facebook Page Photo Post" },
    { value: "facebook_video", label: "Facebook Page Video" },
  ],
  fields: [
    { ...instagramConnectionField, operations: IG_POST_OPS },
    metaImageField(
      ["instagram_photo"],
      `${META_IMAGE_HELP} Instagram takes JPEG only, between 4:5 and 1.91:1 in shape.`
    ),
    metaImageField(["facebook_photo"], META_IMAGE_HELP),
    {
      name: "video",
      label: "Video",
      placeholder: "https://example.com/reel.mp4 or video.file",
      description: META_VIDEO_HELP,
      required: true,
      operations: ["instagram_reel", "facebook_video"],
    },
    {
      name: "carouselMedia",
      label: "Pictures and Videos",
      type: "textarea",
      placeholder: "https://example.com/1.jpg\nhttps://example.com/2.jpg\nhttps://example.com/clip.mp4",
      description:
        "2 to 10, one per line, in the order they are shown: public https addresses or file variables. Pictures JPEG; videos MP4 or MOV.",
      required: true,
      operations: ["instagram_carousel"],
    },
    {
      name: "storyMedia",
      label: "Picture or Video",
      placeholder: "https://example.com/story.jpg or image.file",
      description:
        "One JPEG picture or MP4/MOV video, 9:16 looks best. Stories have no caption and disappear after 24 hours.",
      required: true,
      operations: ["instagram_story"],
    },
    {
      name: "caption",
      label: "Caption",
      type: "textarea",
      placeholder: "New arrivals this week. #newin",
      description: `Up to ${INSTAGRAM_MAX_CAPTION} characters on Instagram. For a Facebook video it is the description.`,
      operations: ["instagram_photo", "instagram_reel", "instagram_carousel", ...FB_POST_OPS],
    },
    {
      name: "videoTitle",
      label: "Title",
      placeholder: "Eid collection 2026",
      operations: ["facebook_video"],
    },
    {
      name: "shareToFeed",
      label: "Also Show In The Feed",
      type: "switch",
      defaultValue: "true",
      description: "On: the Reel also appears in the feed and on the profile grid. Off: only in the Reels tab.",
      operations: ["instagram_reel"],
    },
    {
      name: "coverUrl",
      label: "Cover Image URL",
      placeholder: "https://example.com/cover.jpg",
      description: "Optional: a public JPEG for the Reel's cover. Empty: Instagram picks a frame.",
      operations: ["instagram_reel"],
    },
    {
      name: "accountId",
      label: "Instagram Account ID",
      placeholder: "17841400000000000",
      description:
        "Leave empty: with a Facebook Page credential the Instagram account connected to the Page is used.",
      operations: IG_POST_OPS,
    },
    {
      name: "pageId",
      label: "Page ID",
      placeholder: "100000000000000",
      description: "Leave empty for the Page the credential belongs to.",
      operations: FB_POST_OPS,
    },
  ],
};

export const SocialPostNode = createIntegrationNode(socialPostConfig, (data) =>
  data.image || data.video || data.carouselMedia || data.storyMedia
    ? operationLabel(socialPostConfig, data.operation)
    : "Not Configured"
);

// =========================================================================
// SHOPIFY / WOOCOMMERCE
// =========================================================================
const STORE_LIST_HINT =
  "A list operation returns its items at {{json <name>.items}} and their number at {{<name>.count}}: add a Split Out node with Input List <name> to run the next nodes once per item. Fields support {{variables}}; when this node is an AI Agent tool, use {{$fromAI \"name\" \"what it is\"}} for values the agent should fill in.";

const storeFieldsField = (operations: string[], placeholder: string): IntegrationField => ({
  name: "fields",
  label: "Fields",
  placeholder,
  description:
    "Comma-separated. Only these fields are returned, which keeps a long list small.",
  operations,
});

const storeLimitField = (operations: string[]): IntegrationField => ({
  name: "limit",
  label: "Limit",
  placeholder: "20",
  description: "How many to return (up to 100).",
  operations,
});

export const shopifyConfig: IntegrationConfig = {
  label: "Shopify",
  description:
    "Work with the orders, products, customers and inventory of a Shopify store, and list its abandoned checkouts.",
  logo: "/logos/shopify.svg",
  credentialType: CredentialType.SHOPIFY,
  credentialLabel: "Shopify Credential",
  defaultVariableName: "shopify",
  hint: STORE_LIST_HINT,
  operations: [
    { value: "get_order", label: "Get Order" },
    { value: "list_orders", label: "List Orders" },
    { value: "update_order", label: "Update Order" },
    { value: "get_product", label: "Get Product" },
    { value: "list_products", label: "List Products" },
    { value: "create_product", label: "Create Product" },
    { value: "update_product", label: "Update Product" },
    { value: "get_customer", label: "Get Customer" },
    { value: "search_customers", label: "Search Customers" },
    { value: "create_customer", label: "Create Customer" },
    { value: "update_customer", label: "Update Customer" },
    { value: "get_inventory", label: "Get Inventory Level" },
    { value: "set_inventory", label: "Set Inventory Level" },
    { value: "adjust_inventory", label: "Adjust Inventory Level" },
    { value: "list_locations", label: "List Locations" },
    { value: "list_abandoned_checkouts", label: "List Abandoned Checkouts" },
  ],
  fields: [
    {
      name: "shopDomain",
      label: "Shop Domain",
      placeholder: "my-store.myshopify.com",
      description:
        "The store's myshopify.com address, not its public domain. The credential's token is only sent there.",
      required: true,
    },
    {
      name: "orderId",
      label: "Order ID",
      placeholder: "{{shopify.order.id}}",
      description: "The long number in the order's address in Shopify admin, not #1001.",
      required: true,
      operations: ["get_order", "update_order"],
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      defaultValue: "any",
      options: [
        { value: "any", label: "Any" },
        { value: "open", label: "Open" },
        { value: "closed", label: "Closed" },
        { value: "cancelled", label: "Cancelled" },
      ],
      operations: ["list_orders"],
    },
    {
      name: "financialStatus",
      label: "Payment Status",
      placeholder: "paid",
      description: "paid, pending, authorized, partially_paid, refunded, voided or unpaid.",
      operations: ["list_orders"],
    },
    {
      name: "fulfillmentStatus",
      label: "Fulfillment Status",
      placeholder: "unfulfilled",
      description: "unfulfilled, shipped, partial or unshipped.",
      operations: ["list_orders"],
    },
    {
      name: "createdAfter",
      label: "Created After",
      placeholder: "2026-01-31",
      description: "Only orders created after this date.",
      operations: ["list_orders"],
    },
    {
      name: "note",
      label: "Note",
      type: "textarea",
      placeholder: "Confirmation sent on WhatsApp",
      operations: ["update_order"],
    },
    {
      name: "productId",
      label: "Product ID",
      placeholder: "{{shopify.product.id}}",
      required: true,
      operations: ["get_product", "update_product"],
    },
    {
      name: "title",
      label: "Title",
      placeholder: "Cotton T-shirt",
      required: true,
      operations: ["create_product"],
    },
    {
      name: "title",
      label: "Title",
      placeholder: "Cotton T-shirt",
      operations: ["list_products", "update_product"],
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      placeholder: "<p>Soft cotton, regular fit.</p>",
      description: "Text or HTML.",
      operations: ["create_product", "update_product"],
    },
    {
      name: "price",
      label: "Price",
      placeholder: "19.99",
      operations: ["create_product"],
    },
    {
      name: "sku",
      label: "SKU",
      placeholder: "TSHIRT-M-BLUE",
      operations: ["create_product"],
    },
    {
      name: "vendor",
      label: "Vendor",
      placeholder: "Acme",
      operations: ["create_product", "update_product"],
    },
    {
      name: "productType",
      label: "Product Type",
      placeholder: "Shirts",
      operations: ["create_product", "update_product"],
    },
    {
      name: "productStatus",
      label: "Product Status",
      placeholder: "active",
      description: "active, draft or archived.",
      operations: ["list_products", "create_product", "update_product"],
    },
    {
      name: "customerId",
      label: "Customer ID",
      placeholder: "{{shopify.order.customer.id}}",
      required: true,
      operations: ["get_customer", "update_customer"],
    },
    {
      name: "query",
      label: "Search",
      placeholder: "email:ali@example.com",
      description:
        "Shopify's customer search: a name, or a field such as email:, phone: or country:.",
      required: true,
      operations: ["search_customers"],
    },
    {
      name: "email",
      label: "Email",
      placeholder: "customer@example.com",
      operations: ["update_order", "create_customer", "update_customer"],
    },
    {
      name: "phone",
      label: "Phone",
      placeholder: "+923001234567",
      description: "With country code. Shopify refuses a number another customer has.",
      operations: ["create_customer", "update_customer"],
    },
    {
      name: "firstName",
      label: "First Name",
      placeholder: "Ali",
      operations: ["create_customer", "update_customer"],
    },
    {
      name: "lastName",
      label: "Last Name",
      placeholder: "Khan",
      operations: ["create_customer", "update_customer"],
    },
    {
      name: "tags",
      label: "Tags",
      placeholder: "vip, whatsapp-confirmed",
      description: "Comma-separated. On an update they replace the existing tags.",
      operations: [
        "update_order",
        "create_product",
        "update_product",
        "create_customer",
        "update_customer",
      ],
    },
    {
      name: "inventoryItemId",
      label: "Inventory Item ID",
      placeholder: "{{shopify.variants.0.inventory_item_id}}",
      description:
        "A variant's inventory_item_id, from Get Product (variants.0.inventory_item_id). It is not the product or variant ID.",
      required: true,
      operations: ["get_inventory", "set_inventory", "adjust_inventory"],
    },
    {
      name: "locationId",
      label: "Location ID",
      placeholder: "From List Locations",
      required: true,
      operations: ["set_inventory", "adjust_inventory"],
    },
    {
      name: "locationId",
      label: "Location ID",
      placeholder: "From List Locations",
      description: "Leave empty for every location.",
      operations: ["get_inventory"],
    },
    {
      name: "quantity",
      label: "Quantity",
      placeholder: "25",
      description:
        "Set: the new stock. Adjust: how much to add, or a negative number to take away.",
      required: true,
      operations: ["set_inventory", "adjust_inventory"],
    },
    {
      name: "minAgeMinutes",
      label: "Abandoned At Least (minutes ago)",
      placeholder: "60",
      description: "Checkouts that were last touched this long ago or longer. Default 60.",
      operations: ["list_abandoned_checkouts"],
    },
    {
      name: "maxAgeMinutes",
      label: "Abandoned At Most (minutes ago)",
      placeholder: "120",
      description:
        "Leave out older ones. With a schedule that runs every hour, 60 and 120 give each checkout one reminder.",
      operations: ["list_abandoned_checkouts"],
    },
    {
      name: "contactOnly",
      label: "Only With Contact Details",
      type: "switch",
      defaultValue: "true",
      description: "Leave out checkouts that have no email address and no phone number.",
      operations: ["list_abandoned_checkouts"],
    },
    storeLimitField([
      "list_orders",
      "list_products",
      "search_customers",
      "list_abandoned_checkouts",
    ]),
    storeFieldsField(
      [
        "get_order",
        "list_orders",
        "get_product",
        "list_products",
        "get_customer",
        "search_customers",
      ],
      "id, name, email, total_price"
    ),
    {
      name: "fieldsJson",
      label: "Additional Fields",
      type: "textarea",
      placeholder: '{\n  "metafields": [],\n  "note_attributes": [{ "name": "source", "value": "rxj" }]\n}',
      description: "A JSON object in Shopify's field names, merged into what is sent.",
      operations: [
        "update_order",
        "create_product",
        "update_product",
        "create_customer",
        "update_customer",
      ],
    },
    {
      name: "apiVersion",
      label: "API Version",
      placeholder: "2025-01",
      description: "Leave empty unless you need a newer version of the Admin API.",
    },
  ],
};

export const ShopifyNode = createIntegrationNode(shopifyConfig, (data) =>
  data.shopDomain ? operationLabel(shopifyConfig, data.operation) : "Not Configured"
);

export const shopifyTriggerConfig: IntegrationConfig = {
  label: "Shopify Trigger",
  description:
    "Starts when something happens in your Shopify store. In Shopify admin open Settings > Notifications > Webhooks, create a webhook for the event with format JSON and the Webhook URL below, then copy the signing secret shown on that page into this node. The workflow has to be active.",
  logo: "/logos/shopify.svg",
  trigger: true,
  webhookPath: "shopify",
  summary: "On store event",
  hint: "Available variables: {{shopify.event}}, {{shopify.id}}, {{shopify.email}}, {{shopify.phone}}, {{shopify.customerName}} and {{shopify.shopDomain}}. Everything Shopify sent is at {{json shopify.order}} (or shopify.product, shopify.customer, shopify.checkout), for example {{shopify.order.name}} and {{shopify.order.total_price}}.",
  fields: [
    {
      name: "event",
      label: "Event",
      type: "select",
      defaultValue: SHOPIFY_EVENTS[0].value,
      required: true,
      options: SHOPIFY_EVENTS,
      description:
        "Create the webhook in Shopify for the same event. Other events sent to the URL are ignored.",
    },
    {
      name: "signingSecret",
      label: "Signing Secret",
      placeholder: "From Settings > Notifications > Webhooks",
      description:
        "Used to check that each event really comes from your store. Events are rejected without it. For a webhook made by a custom app, it is the app's API secret key.",
      required: true,
    },
  ],
};

export const ShopifyTriggerNode = createIntegrationNode(
  shopifyTriggerConfig,
  (data) =>
    data.signingSecret
      ? eventLabel(SHOPIFY_EVENTS, data.event) ?? "On store event"
      : "Not Configured"
);

export const woocommerceConfig: IntegrationConfig = {
  label: "WooCommerce",
  description:
    "Work with the orders, products and customers of a WooCommerce store through its REST API.",
  logo: "/logos/woocommerce.svg",
  credentialType: CredentialType.WOOCOMMERCE,
  credentialLabel: "WooCommerce Credential",
  defaultVariableName: "woocommerce",
  hint: STORE_LIST_HINT,
  operations: [
    { value: "get_order", label: "Get Order" },
    { value: "list_orders", label: "List Orders" },
    { value: "update_order", label: "Update Order" },
    { value: "add_order_note", label: "Add Order Note" },
    { value: "get_product", label: "Get Product" },
    { value: "list_products", label: "List Products" },
    { value: "create_product", label: "Create Product" },
    { value: "update_product", label: "Update Product" },
    { value: "get_customer", label: "Get Customer" },
    { value: "list_customers", label: "List Customers" },
    { value: "create_customer", label: "Create Customer" },
    { value: "update_customer", label: "Update Customer" },
  ],
  fields: [
    {
      name: "storeUrl",
      label: "Store URL",
      placeholder: "https://shop.example.com",
      description:
        "The shop's https address. The credential's key and secret are sent there with every request.",
      required: true,
    },
    {
      name: "orderId",
      label: "Order ID",
      placeholder: "{{woocommerce.order.id}}",
      required: true,
      operations: ["get_order", "update_order", "add_order_note"],
    },
    {
      name: "status",
      label: "Status",
      placeholder: "processing",
      description:
        "pending, processing, on-hold, completed, cancelled, refunded or failed.",
      operations: ["list_orders", "update_order"],
    },
    {
      name: "search",
      label: "Search",
      placeholder: "ali@example.com",
      operations: ["list_orders", "list_products", "list_customers"],
    },
    {
      name: "createdAfter",
      label: "Created After",
      placeholder: "2026-01-31",
      description: "Only orders created after this date.",
      operations: ["list_orders"],
    },
    {
      name: "customerNote",
      label: "Customer Note",
      type: "textarea",
      placeholder: "Please leave the parcel with the guard.",
      description: "The note on the order that the customer wrote, or you write for them.",
      operations: ["update_order"],
    },
    {
      name: "note",
      label: "Note",
      type: "textarea",
      placeholder: "Confirmation sent on WhatsApp",
      required: true,
      operations: ["add_order_note"],
    },
    {
      name: "noteForCustomer",
      label: "Send To Customer",
      type: "switch",
      defaultValue: "false",
      description:
        "On: WooCommerce emails the note to the customer. Off: only shop staff see it.",
      operations: ["add_order_note"],
    },
    {
      name: "productId",
      label: "Product ID",
      placeholder: "{{woocommerce.product.id}}",
      required: true,
      operations: ["get_product", "update_product"],
    },
    {
      name: "name",
      label: "Name",
      placeholder: "Cotton T-shirt",
      required: true,
      operations: ["create_product"],
    },
    {
      name: "name",
      label: "Name",
      placeholder: "Cotton T-shirt",
      operations: ["update_product"],
    },
    {
      name: "price",
      label: "Regular Price",
      placeholder: "19.99",
      operations: ["create_product", "update_product"],
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      placeholder: "<p>Soft cotton, regular fit.</p>",
      operations: ["create_product", "update_product"],
    },
    {
      name: "sku",
      label: "SKU",
      placeholder: "TSHIRT-M-BLUE",
      operations: ["list_products", "create_product", "update_product"],
    },
    {
      name: "stockQuantity",
      label: "Stock Quantity",
      placeholder: "25",
      description: "Setting it also switches on stock management for the product.",
      operations: ["create_product", "update_product"],
    },
    {
      name: "productStatus",
      label: "Product Status",
      placeholder: "publish",
      description: "publish, draft, pending or private.",
      operations: ["list_products", "create_product", "update_product"],
    },
    {
      name: "customerId",
      label: "Customer ID",
      placeholder: "{{woocommerce.order.customer_id}}",
      required: true,
      operations: ["get_customer", "update_customer"],
    },
    {
      name: "email",
      label: "Email",
      placeholder: "customer@example.com",
      required: true,
      operations: ["create_customer"],
    },
    {
      name: "email",
      label: "Email",
      placeholder: "customer@example.com",
      operations: ["list_customers", "update_customer"],
    },
    {
      name: "firstName",
      label: "First Name",
      placeholder: "Ali",
      operations: ["create_customer", "update_customer"],
    },
    {
      name: "lastName",
      label: "Last Name",
      placeholder: "Khan",
      operations: ["create_customer", "update_customer"],
    },
    storeLimitField(["list_orders", "list_products", "list_customers"]),
    storeFieldsField(
      [
        "get_order",
        "list_orders",
        "get_product",
        "list_products",
        "get_customer",
        "list_customers",
      ],
      "id, status, total, billing"
    ),
    {
      name: "fieldsJson",
      label: "Additional Fields",
      type: "textarea",
      placeholder: '{\n  "billing": { "phone": "+923001234567" },\n  "meta_data": [{ "key": "source", "value": "rxj" }]\n}',
      description: "A JSON object in WooCommerce's field names, merged into what is sent.",
      operations: [
        "update_order",
        "create_product",
        "update_product",
        "create_customer",
        "update_customer",
      ],
    },
  ],
};

export const WoocommerceNode = createIntegrationNode(woocommerceConfig, (data) =>
  data.storeUrl ? operationLabel(woocommerceConfig, data.operation) : "Not Configured"
);

// =========================================================================
// WORDPRESS
// =========================================================================
const WP_POST_EDIT = ["create_post", "update_post"];
const WP_POST_OPS = ["create_post", "update_post", "get_post", "list_posts"];

export const wordpressConfig: IntegrationConfig = {
  label: "WordPress",
  description:
    "Create, update and read posts and pages of a WordPress site, upload pictures to its media library, and list its categories and tags. Signs in with an application password (WordPress 5.6 or newer, on https).",
  logo: "/logos/wordpress.svg",
  credentialType: CredentialType.WORDPRESS,
  credentialLabel: "WordPress Credential",
  defaultVariableName: "wordpress",
  hint: "A post's result has {{wordpress.id}}, {{wordpress.link}}, {{wordpress.status}} and {{wordpress.title}}; Upload Media gives {{wordpress.id}} (use it as Featured Image ID) and {{wordpress.url}}. Lists come back as {{json wordpress.items}} and {{wordpress.count}}. As an AI Agent tool, creating and updating are \"write\": keep Require approval on, or create drafts only.",
  operations: [
    { value: "create_post", label: "Create Post" },
    { value: "update_post", label: "Update Post" },
    { value: "get_post", label: "Get Post" },
    { value: "list_posts", label: "List Posts" },
    { value: "upload_media", label: "Upload Media" },
    { value: "list_categories", label: "List Categories" },
    { value: "list_tags", label: "List Tags" },
  ],
  fields: [
    {
      name: "siteUrl",
      label: "Site URL",
      placeholder: "https://blog.example.com",
      description: "The site's https address. A site in a folder works too: https://example.com/blog",
      required: true,
    },
    {
      name: "resource",
      label: "Post Type",
      type: "select",
      defaultValue: "posts",
      options: [
        { value: "posts", label: "Posts" },
        { value: "pages", label: "Pages" },
      ],
      operations: WP_POST_OPS,
    },
    {
      name: "postId",
      label: "Post ID",
      placeholder: "{{wordpress.id}}",
      required: true,
      operations: ["update_post", "get_post"],
    },
    {
      name: "title",
      label: "Title",
      placeholder: "{{article.title}}",
      description: "Required for Create Post; on Update Post, empty keeps the title.",
      operations: WP_POST_EDIT,
    },
    {
      name: "content",
      label: "Content",
      type: "textarea",
      placeholder: "<p>{{article.body}}</p>",
      description: "HTML or plain text. Empty on Update Post keeps the content.",
      operations: WP_POST_EDIT,
    },
    {
      name: "excerpt",
      label: "Excerpt",
      type: "textarea",
      placeholder: "A short summary for lists and search results",
      operations: WP_POST_EDIT,
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      defaultValue: "draft",
      options: [
        { value: "draft", label: "Draft" },
        { value: "publish", label: "Publish" },
        { value: "pending", label: "Pending review" },
        { value: "private", label: "Private" },
        { value: "future", label: "Scheduled (needs Publish Date)" },
      ],
      description: "Draft is the safe choice for AI-written posts: you publish them yourself in WordPress.",
      operations: ["create_post"],
    },
    {
      name: "newStatus",
      label: "New Status",
      type: "select",
      defaultValue: "keep",
      options: [
        { value: "keep", label: "Leave as it is" },
        { value: "draft", label: "Draft" },
        { value: "publish", label: "Publish" },
        { value: "pending", label: "Pending review" },
        { value: "private", label: "Private" },
        { value: "future", label: "Scheduled (needs Publish Date)" },
      ],
      operations: ["update_post"],
    },
    {
      name: "date",
      label: "Publish Date",
      placeholder: "2026-12-24T09:00:00",
      description: "Optional; the site's own time zone. Needed for Scheduled.",
      operations: WP_POST_EDIT,
    },
    {
      name: "slug",
      label: "Slug",
      placeholder: "my-first-post",
      description: "The post's address part. Empty: WordPress makes one from the title.",
      operations: WP_POST_EDIT,
    },
    {
      name: "categories",
      label: "Category IDs",
      placeholder: "3, 7",
      description: "Comma-separated ids (List Categories shows them). Posts only.",
      operations: WP_POST_EDIT,
    },
    {
      name: "tags",
      label: "Tag IDs",
      placeholder: "12, 15",
      description: "Comma-separated ids (List Tags shows them). Posts only.",
      operations: WP_POST_EDIT,
    },
    {
      name: "featuredMediaId",
      label: "Featured Image ID",
      placeholder: "{{media.id}}",
      description: "The id of a picture in the media library, e.g. from an Upload Media node before this one.",
      operations: WP_POST_EDIT,
    },
    {
      name: "fieldsJson",
      label: "Additional Fields (JSON)",
      type: "textarea",
      placeholder: '{"comment_status": "closed", "meta": {"_yoast_wpseo_metadesc": "..."}}',
      description: "Anything else, in WordPress's own field names, merged into what is sent.",
      operations: WP_POST_EDIT,
    },
    {
      name: "search",
      label: "Search",
      placeholder: "shipping",
      description: "Optional: only what contains this text.",
      operations: ["list_posts", "list_categories", "list_tags"],
    },
    {
      name: "listStatus",
      label: "Status",
      type: "select",
      defaultValue: "publish",
      options: [
        { value: "publish", label: "Published" },
        { value: "any", label: "Any" },
        { value: "draft", label: "Draft" },
        { value: "pending", label: "Pending review" },
        { value: "future", label: "Scheduled" },
        { value: "private", label: "Private" },
      ],
      operations: ["list_posts"],
    },
    {
      name: "limit",
      label: "Limit",
      placeholder: "10",
      description: "At most 100.",
      operations: ["list_posts", "list_categories", "list_tags"],
    },
    {
      name: "file",
      label: "File",
      placeholder: "image.file",
      description: "A file variable: a picture from Image Generation, an HTTP Request download, a form upload.",
      required: true,
      operations: ["upload_media"],
    },
    {
      name: "mediaTitle",
      label: "Title",
      placeholder: "Product photo",
      operations: ["upload_media"],
    },
    {
      name: "altText",
      label: "Alt Text",
      placeholder: "A red cotton kurta on a white background",
      description: "What the picture shows, for screen readers and SEO.",
      operations: ["upload_media"],
    },
  ],
};

export const WordpressNode = createIntegrationNode(wordpressConfig, (data) =>
  data.siteUrl ? operationLabel(wordpressConfig, data.operation) : "Not Configured"
);

// =========================================================================
// GOOGLE SEARCH CONSOLE
// =========================================================================
const SITE_OPS = ["search_analytics", "inspect_url", "list_sitemaps"];

export const searchConsoleConfig: IntegrationConfig = {
  label: "Google Search Console",
  description:
    "How your site does in Google Search: clicks, impressions, CTR and position by query, page, country, device or date; whether a page is indexed; your sites and sitemaps. Read-only.",
  logo: "/logos/google-search-console.svg",
  credentialTypeFor: (values) =>
    values.authentication === "service_account"
      ? CredentialType.GOOGLE_SEARCH_CONSOLE
      : CredentialType.GOOGLE_OAUTH2,
  credentialLabel: "Credential",
  defaultVariableName: "searchConsole",
  hint: "Search Analytics gives {{json searchConsole.rows}} (each with its dimensions, clicks, impressions, ctr from 0 to 1, and position), {{searchConsole.count}} and {{searchConsole.totals.clicks}}. Add a Split Out on searchConsole.rows to handle them one by one. Inspect URL gives {{searchConsole.indexed}}, {{searchConsole.coverageState}} and {{searchConsole.lastCrawlTime}}. Search data is about three days behind.",
  operations: [
    { value: "search_analytics", label: "Search Analytics (performance)" },
    { value: "inspect_url", label: "Inspect URL (is it indexed?)" },
    { value: "list_sites", label: "List Sites" },
    { value: "list_sitemaps", label: "List Sitemaps" },
  ],
  fields: [
    {
      name: "authentication",
      label: "Authentication",
      type: "select",
      defaultValue: "oauth",
      options: [
        { value: "oauth", label: "Google account (sign in with Google)" },
        { value: "service_account", label: "Service account" },
      ],
      description:
        "A Google account that can open the property in Search Console, or a service account whose email you added there under Settings > Users and permissions. A Google account connected before this node existed has to be connected again.",
    },
    {
      name: "siteUrl",
      label: "Site",
      placeholder: "https://example.com/ or sc-domain:example.com",
      description: "The property exactly as Search Console shows it. List Sites shows them.",
      required: true,
      operations: SITE_OPS,
    },
    {
      name: "startDate",
      label: "Start Date",
      placeholder: "28 days ago",
      description: "2026-11-01, or \"N days ago\". Empty: 28 days before End Date.",
      operations: ["search_analytics"],
    },
    {
      name: "endDate",
      label: "End Date",
      placeholder: "3 days ago",
      description: "Empty: three days ago, the newest final data.",
      operations: ["search_analytics"],
    },
    {
      name: "dimensions",
      label: "Group By",
      placeholder: "query",
      description: "Comma-separated: query, page, country, device, date, searchAppearance. Empty: query.",
      operations: ["search_analytics"],
    },
    {
      name: "searchType",
      label: "Search Type",
      type: "select",
      defaultValue: "web",
      options: [
        { value: "web", label: "Web" },
        { value: "image", label: "Image" },
        { value: "video", label: "Video" },
        { value: "news", label: "News" },
        { value: "discover", label: "Discover" },
        { value: "googleNews", label: "Google News" },
      ],
      operations: ["search_analytics"],
    },
    {
      name: "queryContains",
      label: "Only Queries Containing",
      placeholder: "kurta",
      operations: ["search_analytics"],
    },
    {
      name: "pageContains",
      label: "Only Pages Containing",
      placeholder: "/blog/",
      operations: ["search_analytics"],
    },
    {
      name: "country",
      label: "Only Country",
      placeholder: "pak",
      description: "A three-letter code: pak, are, sau, gbr, usa.",
      operations: ["search_analytics"],
    },
    {
      name: "device",
      label: "Only Device",
      placeholder: "mobile",
      description: "desktop, mobile or tablet.",
      operations: ["search_analytics"],
    },
    {
      name: "rowLimit",
      label: "Rows",
      placeholder: "100",
      description: "The top rows by clicks. At most 1000.",
      operations: ["search_analytics"],
    },
    {
      name: "inspectionUrl",
      label: "Page URL",
      placeholder: "https://example.com/blog/my-post",
      description: "A page of the Site. Google allows about 2,000 inspections a day per property.",
      required: true,
      operations: ["inspect_url"],
    },
  ],
};

// =========================================================================
// LINKEDIN
// =========================================================================
export const linkedinConfig: IntegrationConfig = {
  label: "LinkedIn",
  description:
    "Post on LinkedIn as yourself, or as a Company Page you administer: text, a link with its preview card, or a picture. The post is public as soon as the node has run.",
  logo: "/logos/linkedin.svg",
  credentialType: CredentialType.LINKEDIN,
  credentialLabel: "LinkedIn Account",
  defaultVariableName: "linkedin",
  hint: "The result has {{linkedin.id}} (the post's urn) and {{linkedin.url}}. #words become hashtags; every other character is shown as written. A LinkedIn sign-in lasts 60 days: when it expires the node says so, and Reconnect on the credential renews it. As an AI Agent tool this node publishes what the model writes: keep Require approval on.",
  operations: [
    { value: "create_post", label: "Create Post (text)" },
    { value: "share_link", label: "Share Link" },
    { value: "image_post", label: "Post With Image" },
  ],
  fields: [
    {
      name: "postAs",
      label: "Post As",
      type: "select",
      defaultValue: "person",
      options: [
        { value: "person", label: "Me (my profile)" },
        { value: "organization", label: "A Company Page" },
      ],
      description:
        "A Company Page needs LinkedIn's approval for your app (Community Management API) and LINKEDIN_ORGANIZATION_POSTS=true on the server.",
    },
    {
      name: "organizationId",
      label: "Company Page ID",
      placeholder: "12345678",
      description: "The number in the page's admin address: linkedin.com/company/12345678/admin",
      required: true,
      showWhen: (values) => values.postAs === "organization",
    },
    {
      name: "text",
      label: "Text",
      type: "textarea",
      placeholder: "We are hiring! {{job.title}} in Lahore. #hiring #jobs",
      description: "Up to 3000 characters. Required for a text post; optional with a link or a picture.",
    },
    {
      name: "linkUrl",
      label: "Link",
      placeholder: "https://example.com/blog/new-collection",
      required: true,
      operations: ["share_link"],
    },
    {
      name: "linkTitle",
      label: "Link Title",
      placeholder: "Our new collection",
      operations: ["share_link"],
    },
    {
      name: "linkDescription",
      label: "Link Description",
      placeholder: "Twenty new designs for winter",
      operations: ["share_link"],
    },
    {
      name: "image",
      label: "Image",
      placeholder: "https://example.com/photo.jpg or image.file",
      description: "JPEG, PNG or GIF up to 8 MB: a public https address or a file variable.",
      required: true,
      operations: ["image_post"],
    },
    {
      name: "altText",
      label: "Alt Text",
      placeholder: "Our team at the Lahore office",
      operations: ["image_post"],
    },
    {
      name: "visibility",
      label: "Visibility",
      type: "select",
      defaultValue: "PUBLIC",
      options: [
        { value: "PUBLIC", label: "Anyone" },
        { value: "CONNECTIONS", label: "Connections only (profile posts)" },
      ],
    },
  ],
};

export const LinkedinNode = createIntegrationNode(linkedinConfig, (data) =>
  data.text || data.linkUrl || data.image ? operationLabel(linkedinConfig, data.operation) : "Not Configured"
);

// =========================================================================
// S3 STORAGE
// =========================================================================
export const s3StorageConfig: IntegrationConfig = {
  label: "S3 Storage",
  description:
    "Files in your own bucket on Amazon S3, Cloudflare R2, Backblaze B2, Wasabi, DigitalOcean Spaces or MinIO: upload, download, list, delete, and links. For files larger than a workflow file, and for videos that Instagram, YouTube or a customer has to fetch.",
  logo: "/logos/s3-storage.svg",
  credentialType: CredentialType.S3,
  credentialLabel: "S3 Credential",
  defaultVariableName: "storage",
  hint: "Upload gives {{storage.key}} and, with a Public Base URL, {{storage.url}}. Get Link gives {{storage.url}}, a signed link that works until {{storage.expiresAt}}: use it as the Video of an Instagram / Facebook Post node. Download gives {{storage.file}} (at most the workflow file size). List gives {{json storage.items}}.",
  operations: [
    { value: "upload", label: "Upload File" },
    { value: "get_link", label: "Get Link (temporary)" },
    { value: "download", label: "Download File" },
    { value: "list", label: "List Files" },
    { value: "delete", label: "Delete File" },
  ],
  fields: [
    {
      name: "bucket",
      label: "Bucket",
      placeholder: "my-shop-media",
      required: true,
    },
    {
      name: "file",
      label: "File",
      placeholder: "image.file",
      description: "A file variable from an earlier node.",
      required: true,
      operations: ["upload"],
    },
    {
      name: "key",
      label: "Key (path in the bucket)",
      placeholder: "reels/{{ $today }}/video.mp4",
      description:
        "Folders are part of the key. Required, except on Upload: empty there uses the file's name, and a file with the same key is replaced.",
      operations: ["upload", "download", "get_link", "delete"],
    },
    {
      name: "expiresMinutes",
      label: "Link Works For (minutes)",
      placeholder: "60",
      description: "At most 10080 (7 days). Anyone with the link can download the file until then.",
      operations: ["get_link"],
    },
    {
      name: "prefix",
      label: "Only Keys Starting With",
      placeholder: "reels/",
      operations: ["list"],
    },
    {
      name: "limit",
      label: "Limit",
      placeholder: "100",
      description: "At most 1000.",
      operations: ["list"],
    },
    {
      name: "publicBaseUrl",
      label: "Public Base URL",
      placeholder: "https://media.example.com",
      description:
        "Optional: when the bucket is public (an R2 public bucket or custom domain, a CDN), its address. The result's url is then this plus the key, a link that never expires.",
      operations: ["upload", "list", "get_link"],
    },
  ],
};

export const S3StorageNode = createIntegrationNode(s3StorageConfig, (data) =>
  data.bucket ? operationLabel(s3StorageConfig, data.operation) : "Not Configured"
);

// =========================================================================
// YOUTUBE
// =========================================================================
const YT_EDIT = ["upload_video", "update_video"];

export const youtubeConfig: IntegrationConfig = {
  label: "YouTube",
  description:
    "Upload videos to your channel, change their title, description, tags, privacy and thumbnail, list your videos with their views, and read and reply to comments.",
  logo: "/logos/youtube.svg",
  credentialType: CredentialType.YOUTUBE,
  credentialLabel: "YouTube Channel",
  defaultVariableName: "youtube",
  hint: "Upload Video gives {{youtube.id}} and {{youtube.url}}. Until your Google app has passed Google's YouTube audit, YouTube keeps uploaded videos private. A video up to 512 MB: a public https link (an S3 Storage Get Link) or a file variable. List Comments gives {{json youtube.items}}, each with a commentId for Reply to Comment. Each upload uses 1,600 of the project's 10,000 daily quota units. As an AI Agent tool, uploads, changes and replies ask for approval by default.",
  operations: [
    { value: "upload_video", label: "Upload Video" },
    { value: "update_video", label: "Update Video Details" },
    { value: "set_thumbnail", label: "Set Thumbnail" },
    { value: "get_video", label: "Get Video" },
    { value: "list_videos", label: "List My Videos" },
    { value: "list_comments", label: "List Comments" },
    { value: "reply_comment", label: "Reply to Comment" },
  ],
  fields: [
    {
      name: "video",
      label: "Video",
      placeholder: "{{storage.url}} or video.file",
      description: "A public https link to an MP4 or MOV (up to 512 MB), or a file variable.",
      required: true,
      operations: ["upload_video"],
    },
    {
      name: "videoId",
      label: "Video ID",
      placeholder: "dQw4w9WgXcQ or https://youtu.be/...",
      description: "The 11-character id, or the video's address. List Comments: empty means every video of the channel.",
      operations: ["update_video", "set_thumbnail", "get_video", "list_comments"],
    },
    {
      name: "title",
      label: "Title",
      placeholder: "{{article.title}}",
      description: "Up to 100 characters, no < or >. Required for an upload; on Update, empty keeps it.",
      operations: YT_EDIT,
    },
    {
      name: "description",
      label: "Description",
      type: "textarea",
      placeholder: "{{article.summary}}",
      description: "Up to 5000 characters, no < or >.",
      operations: YT_EDIT,
    },
    {
      name: "tags",
      label: "Tags",
      placeholder: "recipe, lahore, street food",
      description: "Comma-separated; 500 characters together at most.",
      operations: YT_EDIT,
    },
    {
      name: "privacyStatus",
      label: "Privacy",
      type: "select",
      defaultValue: "private",
      options: [
        { value: "private", label: "Private" },
        { value: "unlisted", label: "Unlisted" },
        { value: "public", label: "Public" },
      ],
      description: "Private is the safe default for videos a workflow made. Unverified apps' uploads stay private anyway.",
      operations: ["upload_video"],
    },
    {
      name: "newPrivacy",
      label: "New Privacy",
      type: "select",
      defaultValue: "keep",
      options: [
        { value: "keep", label: "Leave as it is" },
        { value: "private", label: "Private" },
        { value: "unlisted", label: "Unlisted" },
        { value: "public", label: "Public" },
      ],
      operations: ["update_video"],
    },
    {
      name: "publishAt",
      label: "Publish At",
      placeholder: "2026-12-24T09:00:00+05:00",
      description: "Optional: YouTube makes the video public then. It is uploaded as Private until that time.",
      operations: YT_EDIT,
    },
    {
      name: "categoryId",
      label: "Category",
      type: "select",
      defaultValue: "22",
      options: [
        { value: "22", label: "People & Blogs" },
        { value: "26", label: "Howto & Style" },
        { value: "27", label: "Education" },
        { value: "28", label: "Science & Technology" },
        { value: "24", label: "Entertainment" },
        { value: "25", label: "News & Politics" },
        { value: "19", label: "Travel & Events" },
        { value: "17", label: "Sports" },
        { value: "10", label: "Music" },
        { value: "20", label: "Gaming" },
        { value: "2", label: "Autos & Vehicles" },
        { value: "15", label: "Pets & Animals" },
        { value: "1", label: "Film & Animation" },
        { value: "23", label: "Comedy" },
        { value: "29", label: "Nonprofits & Activism" },
      ],
      operations: ["upload_video"],
    },
    {
      name: "madeForKids",
      label: "Made For Kids",
      type: "switch",
      defaultValue: "false",
      description: "YouTube requires the answer. On: comments and some features are off for the video.",
      operations: ["upload_video"],
    },
    {
      name: "notifySubscribers",
      label: "Notify Subscribers",
      type: "switch",
      defaultValue: "true",
      operations: ["upload_video"],
    },
    {
      name: "thumbnail",
      label: "Thumbnail",
      placeholder: "https://example.com/thumb.jpg or image.file",
      description: "JPEG or PNG up to 2 MB, 1280 x 720 looks best. Needs a verified channel (youtube.com/verify).",
      required: true,
      operations: ["set_thumbnail"],
    },
    {
      name: "commentId",
      label: "Comment ID",
      placeholder: "{{item.commentId}}",
      required: true,
      operations: ["reply_comment"],
    },
    {
      name: "replyText",
      label: "Reply",
      type: "textarea",
      placeholder: "Thanks for watching, {{item.author}}!",
      required: true,
      operations: ["reply_comment"],
    },
    {
      name: "limit",
      label: "Limit",
      placeholder: "25",
      description: "At most 50.",
      operations: ["list_videos", "list_comments"],
    },
  ],
};

export const YoutubeNode = createIntegrationNode(youtubeConfig, (data) => operationLabel(youtubeConfig, data.operation));

// =========================================================================
// RENDER VIDEO (Creatomate, JSON2Video)
// =========================================================================
export const renderVideoConfig: IntegrationConfig = {
  label: "Render Video",
  description:
    "Make a finished video (a Reel, a Short, a YouTube video) from a template you designed, or from a JSON description: texts, pictures, music, AI voice-over and subtitles. Rendered by Creatomate or JSON2Video with your own API key; the workflow waits until the video is ready.",
  logo: "/logos/render-video.svg",
  credentialTypeFor: (values) =>
    values.operation === "json2video" ? CredentialType.JSON2VIDEO : CredentialType.CREATOMATE,
  credentialLabel: "API Key",
  defaultVariableName: "video",
  hint: "The result has {{video.url}}, the finished MP4 at the service: use it as the Video of an Instagram / Facebook Post (Reel) or a YouTube Upload, or upload it to S3 Storage to keep it. With Save As File also {{video.file}} (up to 10 MB). Rendering usually takes 1 to 5 minutes; the run waits up to 20, sleeping in between. Every render is paid at the service.",
  operations: [
    { value: "creatomate", label: "Creatomate" },
    { value: "json2video", label: "JSON2Video" },
  ],
  fields: [
    {
      name: "mode",
      label: "Make It From",
      type: "select",
      defaultValue: "template",
      options: [
        { value: "template", label: "A template (designed at the service)" },
        { value: "json", label: "A JSON description (advanced)" },
      ],
    },
    {
      name: "templateId",
      label: "Template ID",
      placeholder: "Creatomate: 8a4b2c1d-... JSON2Video: the template's id",
      description:
        "Creatomate: open the template, Use template > API Integration, copy the template_id. JSON2Video: the id shown with the template in your dashboard.",
      required: true,
      showWhen: (values) => values.mode !== "json",
    },
    {
      name: "values",
      label: "Template Values",
      type: "textarea",
      placeholder: "Title.text: {{article.title}}\nVoiceover.source: {{article.script}}\nPhoto.source: {{image.url}}",
      description:
        "One \"name: value\" per line. Creatomate: the element's name and property (Title.text, Photo.source). JSON2Video: the template's variable names. Pictures and sounds are public https addresses.",
      showWhen: (values) => values.mode !== "json",
    },
    {
      name: "sourceJson",
      label: "Video JSON",
      type: "textarea",
      placeholder: '{"output_format": "mp4", "width": 1080, "height": 1920, "elements": [...]}',
      description:
        "Creatomate: a source object (creatomate.com/docs). JSON2Video: a movie with \"scenes\" (json2video.com/docs). Use {{json variable}} to put text in safely.",
      required: true,
      showWhen: (values) => values.mode === "json",
    },
    {
      name: "saveAsFile",
      label: "Save As File",
      type: "switch",
      defaultValue: "false",
      description: "Also keep the video as a workflow file (only when it is at most 10 MB), for an email attachment or Telegram.",
    },
  ],
};

export const RenderVideoNode = createIntegrationNode(renderVideoConfig, (data) =>
  data.templateId || data.sourceJson ? operationLabel(renderVideoConfig, data.operation) : "Not Configured"
);

// =========================================================================
// REDDIT
// =========================================================================
export const redditConfig: IntegrationConfig = {
  label: "Reddit",
  description:
    "Find people on Reddit asking for what you offer: search a subreddit or all of Reddit, read a subreddit's new posts, or a post with its comments. Read-only, with your own Reddit app.",
  logo: "/logos/reddit.svg",
  credentialType: CredentialType.REDDIT,
  credentialLabel: "Reddit App",
  defaultVariableName: "reddit",
  hint: "Search and New Posts give {{json reddit.items}}, each with id, title, text, author, subreddit, url, score, comments and createdAt; add a Split Out on reddit.items and an AI node to score each post. With a schedule, set Only Posts From The Last to the schedule's interval so no post is seen twice (or keep the ids in a Data Table). Reply on Reddit yourself: the node only reads.",
  operations: [
    { value: "search_posts", label: "Search Posts" },
    { value: "new_posts", label: "New Posts in a Subreddit" },
    { value: "get_post", label: "Get Post with Comments" },
  ],
  fields: [
    {
      name: "subreddit",
      label: "Subreddit",
      placeholder: "smallbusiness or smallbusiness+entrepreneur",
      description: "Without r/. Search: empty searches all of Reddit. Several with +.",
      operations: ["search_posts", "new_posts"],
    },
    {
      name: "query",
      label: "Search",
      placeholder: "\"looking for\" (website OR developer)",
      description: "Reddit's search: words, \"exact phrases\", OR, and -word to leave out.",
      required: true,
      operations: ["search_posts"],
    },
    {
      name: "sort",
      label: "Sort",
      type: "select",
      defaultValue: "new",
      options: [
        { value: "new", label: "Newest" },
        { value: "relevance", label: "Most relevant" },
        { value: "top", label: "Top" },
        { value: "hot", label: "Hot" },
        { value: "comments", label: "Most comments" },
      ],
      operations: ["search_posts"],
    },
    {
      name: "time",
      label: "From The Last",
      type: "select",
      defaultValue: "week",
      options: [
        { value: "hour", label: "Hour" },
        { value: "day", label: "Day" },
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
        { value: "year", label: "Year" },
        { value: "all", label: "All time" },
      ],
      operations: ["search_posts"],
    },
    {
      name: "newerThanMinutes",
      label: "Only Posts From The Last (minutes)",
      placeholder: "60",
      description: "Optional: posts older than this are left out. Use the schedule's interval.",
      operations: ["search_posts", "new_posts"],
    },
    {
      name: "postId",
      label: "Post ID",
      placeholder: "{{item.id}} or the post's address",
      required: true,
      operations: ["get_post"],
    },
    {
      name: "limit",
      label: "Limit",
      placeholder: "25",
      description: "At most 100.",
    },
  ],
};

export const RedditNode = createIntegrationNode(redditConfig, (data) => operationLabel(redditConfig, data.operation));

// =========================================================================
// HUNTER.IO
// =========================================================================
export const hunterConfig: IntegrationConfig = {
  label: "Hunter.io",
  description:
    "Find the email addresses a company publishes, a person's email from their name and the company's domain, and check that an address delivers. Each lookup uses your Hunter credits.",
  logo: "/logos/hunter.svg",
  credentialType: CredentialType.HUNTER,
  credentialLabel: "Hunter API Key",
  defaultVariableName: "hunter",
  hint: "Domain Search gives {{json hunter.emails}} (email, type, confidence, name, position, linkedin) and {{hunter.organization}}. Email Finder gives {{hunter.email}}, {{hunter.found}} and {{hunter.score}}. Email Verifier gives {{hunter.status}} (valid, invalid, accept_all, webmail, disposable, unknown) and {{hunter.deliverable}}. Only write to people with a clear, lawful reason, and always add an opt-out line.",
  operations: [
    { value: "domain_search", label: "Domain Search (a company's emails)" },
    { value: "email_finder", label: "Email Finder (a person's email)" },
    { value: "email_verifier", label: "Email Verifier" },
    { value: "account", label: "Account (credits left)" },
  ],
  fields: [
    {
      name: "domain",
      label: "Domain",
      placeholder: "example.com",
      description: "A domain, a website address or an email address (its domain is used). Or leave it empty and fill in Company.",
      operations: ["domain_search", "email_finder"],
    },
    {
      name: "company",
      label: "Company",
      placeholder: "Acme Traders",
      description: "Used when Domain is empty; a domain finds more.",
      operations: ["domain_search", "email_finder"],
    },
    {
      name: "firstName",
      label: "First Name",
      placeholder: "{{lead.firstName}}",
      operations: ["email_finder"],
    },
    {
      name: "lastName",
      label: "Last Name",
      placeholder: "{{lead.lastName}}",
      operations: ["email_finder"],
    },
    {
      name: "fullName",
      label: "Full Name",
      placeholder: "Ali Khan",
      description: "Instead of First and Last Name.",
      operations: ["email_finder"],
    },
    {
      name: "emailType",
      label: "Type",
      type: "select",
      defaultValue: "all",
      options: [
        { value: "all", label: "All" },
        { value: "personal", label: "Personal (people)" },
        { value: "generic", label: "Generic (info@, sales@)" },
      ],
      operations: ["domain_search"],
    },
    {
      name: "department",
      label: "Department",
      placeholder: "sales",
      description: "Optional: executive, it, finance, management, sales, legal, support, hr, marketing, communication...",
      operations: ["domain_search"],
    },
    {
      name: "limit",
      label: "Limit",
      placeholder: "10",
      description: "At most 100.",
      operations: ["domain_search"],
    },
    {
      name: "email",
      label: "Email",
      placeholder: "{{hunter.email}}",
      required: true,
      operations: ["email_verifier"],
    },
  ],
};

export const HunterNode = createIntegrationNode(hunterConfig, (data) => operationLabel(hunterConfig, data.operation));

export const SearchConsoleNode = createIntegrationNode(searchConsoleConfig, (data) =>
  data.siteUrl || data.operation === "list_sites"
    ? operationLabel(searchConsoleConfig, data.operation)
    : "Not Configured"
);

export const woocommerceTriggerConfig: IntegrationConfig = {
  label: "WooCommerce Trigger",
  description:
    "Starts when something happens in your WooCommerce store. Activate the workflow first, then in WordPress open WooCommerce > Settings > Advanced > Webhooks, add a webhook with status Active, the topic for the event, the Webhook URL below as Delivery URL, and the same Secret as here.",
  logo: "/logos/woocommerce.svg",
  trigger: true,
  webhookPath: "woocommerce",
  summary: "On store event",
  hint: "Available variables: {{woocommerce.event}}, {{woocommerce.id}}, {{woocommerce.email}}, {{woocommerce.phone}}, {{woocommerce.customerName}} and {{woocommerce.storeUrl}}. Everything WooCommerce sent is at {{json woocommerce.order}} (or woocommerce.product, woocommerce.customer), for example {{woocommerce.order.number}} and {{woocommerce.order.total}}.",
  fields: [
    {
      name: "event",
      label: "Event",
      type: "select",
      defaultValue: WOOCOMMERCE_EVENTS[0].value,
      required: true,
      options: WOOCOMMERCE_EVENTS,
      description:
        "Order paid: give the WooCommerce webhook the topic Order updated. The run starts once per order, when it first has a payment date.",
    },
    {
      name: "orderStatus",
      label: "Only When The Order Status Is",
      placeholder: "processing",
      description:
        "For order events: pending, processing, on-hold, completed, cancelled, refunded or failed. An order starts one run per status.",
    },
    {
      name: "secret",
      label: "Secret",
      placeholder: "any-long-random-text",
      description:
        "Type the same text into the webhook's Secret field in WooCommerce. Events that are not signed with it are rejected.",
      required: true,
    },
  ],
};

export const WoocommerceTriggerNode = createIntegrationNode(
  woocommerceTriggerConfig,
  (data) =>
    data.secret
      ? eventLabel(WOOCOMMERCE_EVENTS, data.event) ?? "On store event"
      : "Not Configured"
);
