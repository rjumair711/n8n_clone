"use client";

import { S3_PROVIDERS } from "@/lib/s3-options";
import { CredentialType } from "@prisma/client";
import { useRouter } from "next/navigation";
import {
  useCreateCredential,
  useSuspenseCredential,
  useUpdateCredential,
} from "../hooks/use-credentials";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import {
  Card, CardContent, CardDescription,
  CardHeader, CardTitle,
} from "@/components/ui/card";
import {
  Form, FormControl, FormField,
  FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@/components/ui/select";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import React from "react";

// FIX: Changed from z.enum to z.nativeEnum to match Prisma enum perfectly
const formSchema = z.object({
  // Required on create; checked in onSubmit because an existing credential
  // with an empty name gets a default name instead of an error
  name: z.string(),
  type: z.nativeEnum(CredentialType),
  // Checked in onSubmit: required on create, and when editing an empty
  // value keeps the saved secret
  value: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

const credentialTypeOptions = [
  { value: CredentialType.OPENAI, label: "OpenAI", logo: "/logos/openai.svg" },
  { value: CredentialType.ANTHROPIC, label: "Anthropic", logo: "/logos/anthropic.svg" },
  { value: CredentialType.GEMINI, label: "Gemini", logo: "/logos/gemini.svg" },
  { value: CredentialType.DEEPSEEK, label: "DeepSeek", logo: "/logos/deepseek.svg" },
  { value: CredentialType.KIMI, label: "Kimi (Moonshot AI)", logo: "/logos/kimi.svg" },
  { value: CredentialType.QWEN, label: "Qwen (Alibaba Cloud)", logo: "/logos/qwen.svg" },
  { value: CredentialType.SMTP, label: "SMTP (Email)", logo: "/logos/smtp.jfif" },
  { value: CredentialType.GOOGLE_SHEETS, label: "Google Sheets", logo: "/logos/googleSheet.png" },
  { value: CredentialType.GOOGLE_CALENDAR, label: "Google Calendar", logo: "/logos/calender.png" },
  { value: CredentialType.GOOGLE_SEARCH_CONSOLE, label: "Google Search Console (service account)", logo: "/logos/google-search-console.svg" },
  { value: CredentialType.LINKEDIN, label: "LinkedIn Account", logo: "/logos/linkedin.svg" },
  { value: CredentialType.S3, label: "S3-compatible Storage", logo: "/logos/s3-storage.svg" },
  { value: CredentialType.YOUTUBE, label: "YouTube Channel", logo: "/logos/youtube.svg" },
  { value: CredentialType.CREATOMATE, label: "Creatomate", logo: "/logos/render-video.svg" },
  { value: CredentialType.JSON2VIDEO, label: "JSON2Video", logo: "/logos/render-video.svg" },
  { value: CredentialType.REDDIT, label: "Reddit App", logo: "/logos/reddit.svg" },
  { value: CredentialType.HUNTER, label: "Hunter.io", logo: "/logos/hunter.svg" },
  { value: CredentialType.NOTION, label: "Notion", logo: "/logos/notion.png" }, 
  { value: CredentialType.TELEGRAM, label: "Telegram", logo: "/logos/telegram.jfif" },
  { value: CredentialType.GITHUB, label: "GitHub", logo: "/logos/github.svg" },
  { value: CredentialType.AIRTABLE, label: "Airtable", logo: "/logos/airtable.svg" },
  { value: CredentialType.POSTGRES, label: "Postgres", logo: "/logos/postgres.svg" },
  { value: CredentialType.WHATSAPP, label: "WhatsApp", logo: "/logos/whatsapp.svg" },
  { value: CredentialType.FACEBOOK_PAGE, label: "Facebook Page (Messenger, Instagram, posts)", logo: "/logos/messenger.svg" },
  { value: CredentialType.INSTAGRAM, label: "Instagram (Instagram Login)", logo: "/logos/instagram.svg" },
  { value: CredentialType.GOOGLE_OAUTH2, label: "Google Account (Gmail, Drive, Sheets, Calendar)", logo: "/logos/google.svg" },
  { value: CredentialType.OPENAI_COMPATIBLE, label: "Chat Model API Key (OpenRouter, Groq, DeepSeek...)", logo: "/logos/chat-model.svg" },
  { value: CredentialType.TWILIO, label: "Twilio", logo: "/logos/twilio.svg" },
  { value: CredentialType.RESEND, label: "Resend", logo: "/logos/resend.svg" },
  { value: CredentialType.SENDGRID, label: "SendGrid", logo: "/logos/sendgrid.svg" },
  { value: CredentialType.TAVILY, label: "Tavily (Web Search)", logo: "/logos/web-search.svg" },
  { value: CredentialType.BRAVE_SEARCH, label: "Brave Search (Web Search)", logo: "/logos/web-search.svg" },
  { value: CredentialType.JINA_READER, label: "Jina (Read Web Page, Vector Store reranking)", logo: "/logos/web-page.svg" },
  { value: CredentialType.COHERE, label: "Cohere (Vector Store reranking)", logo: "/logos/chat-model.svg" },
  { value: CredentialType.FIRECRAWL, label: "Firecrawl (Read Web Page)", logo: "/logos/web-page.svg" },
  { value: CredentialType.BROWSER, label: "Hosted Browser (Browser node)", logo: "/logos/web-page.svg" },
  { value: CredentialType.JIRA, label: "Jira", logo: "/logos/jira.svg" },
  { value: CredentialType.HUBSPOT, label: "HubSpot", logo: "/logos/hubspot.svg" },
  { value: CredentialType.SHOPIFY, label: "Shopify", logo: "/logos/shopify.svg" },
  { value: CredentialType.WOOCOMMERCE, label: "WooCommerce", logo: "/logos/woocommerce.svg" },
  { value: CredentialType.WORDPRESS, label: "WordPress", logo: "/logos/wordpress.svg" },
  { value: CredentialType.SALESFORCE, label: "Salesforce Account", logo: "/logos/salesforce.svg" },
  { value: CredentialType.MYSQL, label: "MySQL", logo: "/logos/mysql.svg" },
  { value: CredentialType.SSH, label: "SSH (Server Login)", logo: "/logos/ssh.svg" },
  { value: CredentialType.HTTP_HEADER_AUTH, label: "HTTP Header Auth", logo: "/logos/http.svg" },
  { value: CredentialType.HTTP_BEARER_AUTH, label: "HTTP Bearer Auth", logo: "/logos/http.svg" },
  { value: CredentialType.HTTP_QUERY_AUTH, label: "HTTP Query Auth (key in the URL)", logo: "/logos/http.svg" },
  { value: CredentialType.HTTP_BASIC_AUTH, label: "HTTP Basic Auth", logo: "/logos/http.svg" },
];

// Everything the form shows for a credential type. Add a type here and the
// placeholders, labels and help text follow.
// The credential types entered as a Google service account (project id,
// client email, private key)
const GOOGLE_SERVICE_ACCOUNT_TYPES: string[] = [
  CredentialType.GOOGLE_SHEETS,
  CredentialType.GOOGLE_CALENDAR,
  CredentialType.GOOGLE_SEARCH_CONSOLE,
];
const isGoogleServiceAccountCredential = (type: string) => GOOGLE_SERVICE_ACCOUNT_TYPES.includes(type);

const credentialFieldConfig: Record<CredentialType, {
  namePlaceholder: string;
  // Used when a saved credential has no name
  defaultName: string;
  secretLabel: string;
  secretPlaceholder: string;
  help?: string;
}> = {
  [CredentialType.OPENAI]: {
    namePlaceholder: "My OpenAI Key",
    defaultName: "OpenAI credential",
    secretLabel: "API Key",
    secretPlaceholder: "sk-...",
    help: "Create one at platform.openai.com under API keys.",
  },
  [CredentialType.ANTHROPIC]: {
    namePlaceholder: "My Anthropic Key",
    defaultName: "Anthropic credential",
    secretLabel: "API Key",
    secretPlaceholder: "sk-ant-...",
    help: "Create one in the Anthropic Console under API keys.",
  },
  [CredentialType.GEMINI]: {
    namePlaceholder: "My Gemini Key",
    defaultName: "Gemini credential",
    secretLabel: "API Key",
    secretPlaceholder: "AIza...",
    help: "Create one in Google AI Studio.",
  },
  [CredentialType.DEEPSEEK]: {
    namePlaceholder: "My DeepSeek Key",
    defaultName: "DeepSeek credential",
    secretLabel: "API Key",
    secretPlaceholder: "sk-...",
    help: "Create one at platform.deepseek.com under API keys.",
  },
  [CredentialType.KIMI]: {
    namePlaceholder: "My Kimi Key",
    defaultName: "Kimi credential",
    secretLabel: "API Key",
    secretPlaceholder: "sk-...",
    help: "Create one at platform.moonshot.ai (or platform.moonshot.cn for a China account) under API keys.",
  },
  [CredentialType.QWEN]: {
    namePlaceholder: "My Qwen Key",
    defaultName: "Qwen credential",
    secretLabel: "API Key",
    secretPlaceholder: "sk-...",
    help: "Create one in Alibaba Cloud Model Studio under API keys.",
  },
  [CredentialType.SMTP]: {
    namePlaceholder: "My Gmail SMTP",
    defaultName: "SMTP credential",
    secretLabel: "SMTP Settings",
    secretPlaceholder: "",
  },
  [CredentialType.GOOGLE_SHEETS]: {
    namePlaceholder: "My Google Sheets Account",
    defaultName: "Google Sheets credential",
    secretLabel: "Service Account",
    secretPlaceholder: "",
  },
  [CredentialType.GOOGLE_CALENDAR]: {
    namePlaceholder: "My Google Calendar Account",
    defaultName: "Google Calendar credential",
    secretLabel: "Service Account",
    secretPlaceholder: "",
  },
  [CredentialType.GOOGLE_SEARCH_CONSOLE]: {
    namePlaceholder: "My Search Console Service Account",
    defaultName: "Google Search Console credential",
    secretLabel: "Service Account",
    secretPlaceholder: "",
  },
  [CredentialType.NOTION]: {
    namePlaceholder: "My Notion Workspace",
    defaultName: "Notion credential",
    secretLabel: "Internal Integration Token",
    secretPlaceholder: "secret_... or ntn_...",
    help: "Create an internal integration at notion.so/my-integrations and share your database with it.",
  },
  [CredentialType.TELEGRAM]: {
    namePlaceholder: "My Telegram Bot",
    defaultName: "Telegram credential",
    secretLabel: "Bot Token",
    secretPlaceholder: "123456:ABC-...",
    help: "Message @BotFather on Telegram and use /newbot to get a token.",
  },
  [CredentialType.GITHUB]: {
    namePlaceholder: "My GitHub Token",
    defaultName: "GitHub credential",
    secretLabel: "Personal Access Token",
    secretPlaceholder: "github_pat_... or ghp_...",
    help: "Fine-grained token with Issues and Contents permissions.",
  },
  [CredentialType.AIRTABLE]: {
    namePlaceholder: "My Airtable Token",
    defaultName: "Airtable credential",
    secretLabel: "Personal Access Token",
    secretPlaceholder: "pat...",
    help: "Create one at airtable.com/create/tokens with data.records:read and data.records:write scopes.",
  },
  [CredentialType.POSTGRES]: {
    namePlaceholder: "My Postgres Database",
    defaultName: "Postgres credential",
    secretLabel: "Connection String",
    secretPlaceholder: "postgresql://user:password@host/db?sslmode=require",
    help: "Use a database user that only has the permissions your workflows need.",
  },
  [CredentialType.WHATSAPP]: {
    namePlaceholder: "My WhatsApp Business Account",
    defaultName: "WhatsApp credential",
    secretLabel: "Access Token",
    secretPlaceholder: "Cloud API access token",
    help: "A permanent System User token from Meta Business with the whatsapp_business_messaging permission.",
  },
  [CredentialType.FACEBOOK_PAGE]: {
    namePlaceholder: "My Facebook Page",
    defaultName: "Facebook Page credential",
    secretLabel: "Page Access Token",
    secretPlaceholder: "EAAG...",
    help: "A long-lived Page access token from your Meta app, with pages_messaging for Messenger, instagram_manage_messages for Instagram messages, and pages_manage_posts or instagram_content_publish for posts. It also works for an Instagram account that is connected to the Page.",
  },
  [CredentialType.INSTAGRAM]: {
    namePlaceholder: "My Instagram Account",
    defaultName: "Instagram credential",
    secretLabel: "Instagram Access Token",
    secretPlaceholder: "IGAA...",
    help: "Only for a Meta app that uses Instagram Login: the Instagram user access token of your professional account, with instagram_business_manage_messages and instagram_business_content_publish. An account connected through a Facebook Page uses a Facebook Page credential instead.",
  },
  [CredentialType.GOOGLE_OAUTH2]: {
    namePlaceholder: "My Google Account",
    defaultName: "Google account",
    secretLabel: "Google Account",
    secretPlaceholder: "",
  },
  [CredentialType.OPENAI_COMPATIBLE]: {
    namePlaceholder: "My OpenRouter Key",
    defaultName: "Chat model credential",
    secretLabel: "API Key",
    secretPlaceholder: "sk-or-..., gsk_..., sk-...",
    help: "The API key of the provider you pick in the Chat Model node. Ollama needs no key: type any text.",
  },
  [CredentialType.TWILIO]: {
    namePlaceholder: "My Twilio Account",
    defaultName: "Twilio credential",
    secretLabel: "Account SID and Auth Token",
    secretPlaceholder: "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx:your-auth-token",
    help: "Written as AccountSID:AuthToken. Both are on the Twilio Console dashboard.",
  },
  [CredentialType.RESEND]: {
    namePlaceholder: "My Resend Key",
    defaultName: "Resend credential",
    secretLabel: "API Key",
    secretPlaceholder: "re_...",
    help: "Create one at resend.com under API Keys.",
  },
  [CredentialType.SENDGRID]: {
    namePlaceholder: "My SendGrid Key",
    defaultName: "SendGrid credential",
    secretLabel: "API Key",
    secretPlaceholder: "SG....",
    help: "Create one in SendGrid under Settings > API Keys with Mail Send access.",
  },
  [CredentialType.CREATOMATE]: {
    namePlaceholder: "My Creatomate key",
    defaultName: "Creatomate credential",
    secretLabel: "API Key",
    secretPlaceholder: "",
    help: "In Creatomate open Project settings > API Key and copy it. Used by the Render Video node; every render is paid from your Creatomate plan.",
  },
  [CredentialType.JSON2VIDEO]: {
    namePlaceholder: "My JSON2Video key",
    defaultName: "JSON2Video credential",
    secretLabel: "API Key",
    secretPlaceholder: "",
    help: "In JSON2Video open the dashboard's API Keys page and copy the primary key. Used by the Render Video node; renders use your JSON2Video credits.",
  },
  [CredentialType.REDDIT]: {
    namePlaceholder: "My Reddit app",
    defaultName: "Reddit app",
    secretLabel: "Client ID, Secret and Reddit User Name",
    secretPlaceholder: "client_id:client_secret:your_reddit_username",
    help: "At reddit.com/prefs/apps press \"create another app\", pick \"script\", any name, redirect uri http://localhost. The client id is under the app's name, the secret next to \"secret\". Written as client_id:client_secret:your_reddit_username (Reddit wants to know whose app it is). Read-only. Using Reddit's API for business may need Reddit's agreement: see Reddit's Developer Terms.",
  },
  [CredentialType.HUNTER]: {
    namePlaceholder: "My Hunter key",
    defaultName: "Hunter.io credential",
    secretLabel: "API Key",
    secretPlaceholder: "",
    help: "At hunter.io open API (in the account menu) and copy the key. Every search, finder and verification uses your Hunter credits.",
  },
  [CredentialType.TAVILY]: {
    namePlaceholder: "My Tavily Key",
    defaultName: "Tavily credential",
    secretLabel: "API Key",
    secretPlaceholder: "tvly-...",
    help: "Create one at app.tavily.com. Used by the Web Search node.",
  },
  [CredentialType.BRAVE_SEARCH]: {
    namePlaceholder: "My Brave Search Key",
    defaultName: "Brave Search credential",
    secretLabel: "API Key",
    secretPlaceholder: "BSA...",
    help: "The subscription token from the Brave Search API dashboard. Used by the Web Search node.",
  },
  [CredentialType.JINA_READER]: {
    namePlaceholder: "My Jina Key",
    defaultName: "Jina Reader credential",
    secretLabel: "API Key",
    secretPlaceholder: "jina_...",
    help: "Create one at jina.ai. Used by the Read Web Page node for pages that need JavaScript, and by the Vector Store's Jina reranker.",
  },
  [CredentialType.COHERE]: {
    namePlaceholder: "My Cohere Key",
    defaultName: "Cohere credential",
    secretLabel: "API Key",
    secretPlaceholder: "Your Cohere API key",
    help: "Create one at dashboard.cohere.com under API keys. Used by the Vector Store node to rerank search results.",
  },
  [CredentialType.FIRECRAWL]: {
    namePlaceholder: "My Firecrawl Key",
    defaultName: "Firecrawl credential",
    secretLabel: "API Key",
    secretPlaceholder: "fc-...",
    help: "Create one at firecrawl.dev. Used by the Read Web Page node for pages that need JavaScript.",
  },
  [CredentialType.BROWSER]: {
    namePlaceholder: "My Hosted Browser",
    defaultName: "Hosted browser",
    secretLabel: "WebSocket URL",
    secretPlaceholder: "wss://production-sfo.browserless.io?token=...",
    help: "The wss:// connection address of a hosted browser, with your key in it: Browserless (wss://production-sfo.browserless.io?token=KEY), Browserbase (wss://connect.browserbase.com?apiKey=KEY) or Steel (wss://connect.steel.dev?apiKey=KEY). Used by the Browser node. A self-hosted RXJ server does not need one.",
  },
  [CredentialType.JIRA]: {
    namePlaceholder: "My Jira Account",
    defaultName: "Jira credential",
    secretLabel: "Email and API Token",
    secretPlaceholder: "you@company.com:your-api-token",
    help: "Written as email:token. Create the token at id.atlassian.com under Security > API tokens.",
  },
  [CredentialType.HUBSPOT]: {
    namePlaceholder: "My HubSpot Account",
    defaultName: "HubSpot credential",
    secretLabel: "Private App Access Token",
    secretPlaceholder: "pat-...",
    help: "Create a private app in HubSpot settings with the CRM contacts and deals scopes, and copy its access token.",
  },
  [CredentialType.SHOPIFY]: {
    namePlaceholder: "My Shopify Store",
    defaultName: "Shopify credential",
    secretLabel: "Admin API Access Token",
    secretPlaceholder: "shpat_...",
    help: "In Shopify admin open Settings > Apps and sales channels > Develop apps, create an app, give it the Admin API scopes your workflows need (orders, products, customers, inventory) and install it. The token is shown once.",
  },
  [CredentialType.WOOCOMMERCE]: {
    namePlaceholder: "My WooCommerce Store",
    defaultName: "WooCommerce credential",
    secretLabel: "Consumer Key and Consumer Secret",
    secretPlaceholder: "ck_xxxxxxxx:cs_xxxxxxxx",
    help: "Written as ConsumerKey:ConsumerSecret. Create them in WordPress under WooCommerce > Settings > Advanced > REST API, with Read or Read/Write permission.",
  },
  [CredentialType.WORDPRESS]: {
    namePlaceholder: "My WordPress Site",
    defaultName: "WordPress credential",
    secretLabel: "User Name and Application Password",
    secretPlaceholder: "your-username:abcd efgh ijkl mnop qrst uvwx",
    help: "Written as username:application password. In WordPress open Users > Profile, scroll to Application Passwords, type a name (RXJ) and press Add New Application Password; it is shown once. Not your login password. The user needs the Author or Editor role to create posts. The site must be on https.",
  },
  [CredentialType.YOUTUBE]: {
    namePlaceholder: "My YouTube channel",
    defaultName: "YouTube channel",
    secretLabel: "YouTube Channel",
    secretPlaceholder: "",
  },
  [CredentialType.S3]: {
    namePlaceholder: "My R2 bucket",
    defaultName: "S3 storage credential",
    secretLabel: "Storage Settings",
    secretPlaceholder: "",
  },
  [CredentialType.LINKEDIN]: {
    namePlaceholder: "My LinkedIn",
    defaultName: "LinkedIn account",
    secretLabel: "LinkedIn Account",
    secretPlaceholder: "",
  },
  [CredentialType.SALESFORCE]: {
    namePlaceholder: "My Salesforce Org",
    defaultName: "Salesforce account",
    secretLabel: "Salesforce Account",
    secretPlaceholder: "",
  },
  [CredentialType.SSH]: {
    namePlaceholder: "My VPS",
    defaultName: "SSH credential",
    secretLabel: "SSH Login",
    secretPlaceholder: "",
  },
  [CredentialType.MYSQL]: {
    namePlaceholder: "My MySQL Database",
    defaultName: "MySQL credential",
    secretLabel: "Connection String",
    secretPlaceholder: "mysql://user:password@host:3306/database",
    help: "Use a database user that only has the permissions your workflows need.",
  },
  [CredentialType.HTTP_HEADER_AUTH]: {
    namePlaceholder: "My API Key Header",
    defaultName: "Header Auth credential",
    secretLabel: "Header (Name: value)",
    secretPlaceholder: "X-API-Key: your-key",
    help: "Written as Name: value. The HTTP Request node sends it as a request header.",
  },
  [CredentialType.HTTP_QUERY_AUTH]: {
    namePlaceholder: "My API Key Parameter",
    defaultName: "Query Auth credential",
    secretLabel: "Parameter (name: value)",
    secretPlaceholder: "api_key: your-key",
    help: "Written as name: value, for APIs that only take their key in the address (?api_key=...). The HTTP Request node adds it to the URL when the request is sent; it is not stored in the node.",
  },
  [CredentialType.HTTP_BEARER_AUTH]: {
    namePlaceholder: "My API Token",
    defaultName: "Bearer Auth credential",
    secretLabel: "Bearer Token",
    secretPlaceholder: "The token, without the word Bearer",
    help: "Sent as Authorization: Bearer <token>.",
  },
  [CredentialType.HTTP_BASIC_AUTH]: {
    namePlaceholder: "My API Login",
    defaultName: "Basic Auth credential",
    secretLabel: "Username and Password",
    secretPlaceholder: "username:password",
    help: "Written as username:password.",
  },
};

interface CredentialFormProps {
  initialData?: {
    id?: string;
    name: string;
    type: CredentialType;
    // The saved secret itself is never sent to the browser
    hasSecret?: boolean;
  };
  // For a new credential: the kind to start with
  initialType?: CredentialType;
}

export const CredentialForm = ({ initialData, initialType }: CredentialFormProps) => {
  const router = useRouter();
  const createCredential = useCreateCredential();
  const updateCredential = useUpdateCredential();
  const { handleError, modal } = useUpgradeModal();
  const isEdit = !!initialData?.id;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema), // FIX: Removed 'as any' since types align perfectly now
    defaultValues: {
      name: initialData?.name ?? "",
      type: initialData?.type ?? initialType ?? CredentialType.OPENAI,
      value: "",
    },
  });

  const selectedType = form.watch("type");
  const isGoogleOAuth = selectedType === CredentialType.GOOGLE_OAUTH2;
  const isSalesforce = selectedType === CredentialType.SALESFORCE;
  const isLinkedin = selectedType === CredentialType.LINKEDIN;
  const isYoutube = selectedType === CredentialType.YOUTUBE;
  // These are connected by signing in, not by pasting a secret
  const isOAuth = isGoogleOAuth || isSalesforce || isLinkedin || isYoutube;

  // The Google sign-in sends the user back here when it fails
  const [oauthError, setOauthError] = React.useState<string | null>(null);
  React.useEffect(() => {
    setOauthError(new URLSearchParams(window.location.search).get("oauthError"));
  }, []);

  // SMTP fields
  const [smtpFields, setSmtpFields] = React.useState({
    host: "", port: "465", user: "", pass: "", fromName: "",
  });

  // Shared Service Account fields for both Sheets & Calendar
  const [serviceAccountFields, setServiceAccountFields] = React.useState({
    clientEmail: "",
    privateKey: "",
    projectId: "",
  });

  // SSH: the server and the login are saved together
  const [sshFields, setSshFields] = React.useState({
    host: "",
    port: "22",
    username: "",
    authType: "privateKey",
    password: "",
    privateKey: "",
    passphrase: "",
    hostFingerprint: "",
  });
  const isSsh = selectedType === CredentialType.SSH;

  // S3-compatible storage: provider, endpoint, region and keys together
  const [s3Fields, setS3Fields] = React.useState({
    provider: "aws",
    endpoint: "",
    region: "us-east-1",
    accessKeyId: "",
    secretAccessKey: "",
  });
  const isS3 = selectedType === CredentialType.S3;
  const s3Complete =
    !!s3Fields.accessKeyId.trim() && !!s3Fields.secretAccessKey.trim() &&
    (s3Fields.provider === "aws" || !!s3Fields.endpoint.trim());
  const s3Touched = !!s3Fields.endpoint || !!s3Fields.accessKeyId || !!s3Fields.secretAccessKey;
  const s3Preset = S3_PROVIDERS.find((provider) => provider.value === s3Fields.provider) ?? S3_PROVIDERS[0];
  const smtpComplete =
    !!smtpFields.host.trim() && !!smtpFields.user.trim() && !!smtpFields.pass;
  const smtpTouched =
    !!smtpFields.host || !!smtpFields.user || !!smtpFields.pass || !!smtpFields.fromName;
  const serviceAccountComplete =
    !!serviceAccountFields.clientEmail.trim() && !!serviceAccountFields.privateKey.trim();
  const serviceAccountTouched =
    Object.values(serviceAccountFields).some(Boolean);
  const sshTouched =
    !!sshFields.host || !!sshFields.username || !!sshFields.password ||
    !!sshFields.privateKey || !!sshFields.passphrase || !!sshFields.hostFingerprint;
  // An existing credential's secret is never sent back to the form, so the
  // fields are only filled when creating one or replacing it
  const sshComplete =
    !!sshFields.host.trim() &&
    !!sshFields.username.trim() &&
    (sshFields.authType === "privateKey"
      ? !!sshFields.privateKey.trim()
      : !!sshFields.password);

  React.useEffect(() => {
    if (isSsh && sshComplete) {
      form.setValue("value", JSON.stringify(sshFields), { shouldValidate: true });
    }
  }, [sshFields, isSsh, sshComplete, form]);

  // Sync SMTP → form value
  React.useEffect(() => {
    if (selectedType === CredentialType.SMTP) {
      form.setValue("value", JSON.stringify(smtpFields), { shouldValidate: true });
    }
  }, [smtpFields, selectedType, form]);

  // Sync Google Service Accounts (Sheets & Calendar) → form value
  React.useEffect(() => {
    if (isGoogleServiceAccountCredential(selectedType)) {
      form.setValue("value", JSON.stringify(serviceAccountFields), { shouldValidate: true });
    }
  }, [serviceAccountFields, selectedType, form]);

  const fieldConfig = credentialFieldConfig[selectedType];

  const onSubmit = async (values: FormValues) => {
    if (!isEdit && !values.name.trim()) {
      form.setError("name", { message: "Credential name is required" });
      return;
    }

    const isGoogleServiceAccount = isGoogleServiceAccountCredential(selectedType);

    const isSmtp = selectedType === CredentialType.SMTP;

    // For the types entered as several fields: whether they were filled in
    // completely, and whether anything was typed at all
    const [complete, touched, missing] = isSsh
      ? [sshComplete, sshTouched, "Host, username and a password or private key are required"]
      : isS3
        ? [s3Complete, s3Touched, "Access key ID, secret access key and (except for Amazon S3) the endpoint are required"]
      : isSmtp
        ? [smtpComplete, smtpTouched, "Host, user email and password are required"]
        : isGoogleServiceAccount
          ? [serviceAccountComplete, serviceAccountTouched, "Client email and private key are required"]
          : [!!values.value, !!values.value, "Value is required"];

    // Creating needs the secret. Editing with nothing typed keeps the saved
    // one; half-filled fields would replace it with something that cannot work.
    if (!isOAuth && !complete && (!isEdit || touched)) {
      form.setError("value", { message: missing });
      return;
    }

    // Empty means "keep the saved secret" to the server
    const finalValue = !complete
      ? ""
      : isSsh
        ? JSON.stringify(sshFields)
        : isS3
          ? JSON.stringify(s3Fields)
        : isSmtp
          ? JSON.stringify(smtpFields)
          : isGoogleServiceAccount
            ? JSON.stringify(serviceAccountFields)
            : values.value;

    const finalName = values.name.trim() || fieldConfig.defaultName;

    const payload = { ...values, name: finalName, value: finalValue };

    if (isEdit && initialData?.id) {
      await updateCredential.mutateAsync({ id: initialData.id, ...payload });
    } else {
      await createCredential.mutateAsync(payload, {
        onSuccess: () => router.push("/credentials"),
        onError: (error) => handleError(error),
      });
    }
  };

  const isGoogleServiceAccountType = isGoogleServiceAccountCredential(selectedType);

  return (
    <>
      {modal}
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>{isEdit ? "Edit Credential" : "Create Credential"}</CardTitle>
          <CardDescription>
            {isEdit ? "Update your credential details" : "Add a new credential to your account"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

              {/* Type selector */}
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Credential Type</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (value === CredentialType.SMTP) {
                          form.setValue("value", JSON.stringify(smtpFields));
                        } else if (isGoogleServiceAccountCredential(value)) {
                          form.setValue("value", JSON.stringify(serviceAccountFields));
                        } else {
                          form.setValue("value", "");
                        }
                      }}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select credential type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {credentialTypeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 flex items-center justify-center">
                                <Image src={option.logo} alt={option.label} width={16} height={16} className="object-contain" />
                              </div>
                              {option.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Credential name */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Credential Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={fieldConfig.namePlaceholder}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* S3-compatible storage fields */}
              {isS3 && (
                <div className="space-y-4 rounded-md border p-4 bg-muted/20">
                  <h3 className="text-sm font-medium">Storage Settings</h3>
                  {isEdit && (
                    <p className="text-xs text-muted-foreground">
                      The saved settings are not shown. Fill the fields in again to replace them, or leave them empty to only rename the credential.
                    </p>
                  )}
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Provider</label>
                    <Select
                      value={s3Fields.provider}
                      onValueChange={(value) => {
                        const preset = S3_PROVIDERS.find((provider) => provider.value === value) ?? S3_PROVIDERS[0];
                        setS3Fields({ ...s3Fields, provider: value, endpoint: preset.endpoint, region: preset.region });
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {S3_PROVIDERS.map((provider) => (
                          <SelectItem key={provider.value} value={provider.value}>
                            {provider.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">{s3Preset.help}</p>
                  </div>
                  {s3Fields.provider !== "aws" && (
                    <div className="space-y-2">
                      <label className="text-xs font-medium">Endpoint</label>
                      <Input placeholder={s3Preset.endpoint} value={s3Fields.endpoint}
                        onChange={(e) => setS3Fields({ ...s3Fields, endpoint: e.target.value })} />
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Region</label>
                    <Input placeholder={s3Preset.region} value={s3Fields.region}
                      onChange={(e) => setS3Fields({ ...s3Fields, region: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Access Key ID</label>
                    <Input value={s3Fields.accessKeyId}
                      onChange={(e) => setS3Fields({ ...s3Fields, accessKeyId: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Secret Access Key</label>
                    <Input type="password" value={s3Fields.secretAccessKey}
                      onChange={(e) => setS3Fields({ ...s3Fields, secretAccessKey: e.target.value })} />
                  </div>
                  {form.formState.errors.value && (
                    <p className="text-sm text-destructive">{form.formState.errors.value.message}</p>
                  )}
                </div>
              )}

              {/* SMTP fields */}
              {selectedType === CredentialType.SMTP && (
                <div className="space-y-4 rounded-md border p-4 bg-muted/20">
                  <h3 className="text-sm font-medium">SMTP Settings</h3>
                  {isEdit && (
                    <p className="text-xs text-muted-foreground">
                      The saved settings are not shown. Fill the fields in again to replace them, or leave them empty to only rename the credential.
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-medium">Host</label>
                      <Input placeholder="smtp.gmail.com" value={smtpFields.host}
                        onChange={(e) => setSmtpFields({ ...smtpFields, host: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium">Port</label>
                      <Input placeholder="465" value={smtpFields.port}
                        onChange={(e) => setSmtpFields({ ...smtpFields, port: e.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">User Email</label>
                    <Input placeholder="name@gmail.com" value={smtpFields.user}
                      onChange={(e) => setSmtpFields({ ...smtpFields, user: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Password / App Password</label>
                    <Input type="password" placeholder="••••••••••••••••" value={smtpFields.pass}
                      onChange={(e) => setSmtpFields({ ...smtpFields, pass: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">From Name (optional)</label>
                    <Input placeholder="Muhammad Umair" value={smtpFields.fromName}
                      onChange={(e) => setSmtpFields({ ...smtpFields, fromName: e.target.value })} />
                  </div>
                </div>
              )}

              {/* Google Service Account fields (Sheets & Calendar) */}
              {isGoogleServiceAccountType && (
                <div className="space-y-4 rounded-md border p-4 bg-muted/20">
                  <div className="space-y-1">
                    <h3 className="text-sm font-medium">Google Service Account</h3>
                    <p className="text-xs text-muted-foreground">
                      Create a Service Account in{" "}
                      <a
                        href="https://console.cloud.google.com/iam-admin/serviceaccounts"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        Google Cloud Console
                      </a>
                      , {selectedType === CredentialType.GOOGLE_SEARCH_CONSOLE
                        ? "enable the Google Search Console API, and add the service account email as a user of your property in Search Console (Settings > Users and permissions)."
                        : `enable the ${selectedType === CredentialType.GOOGLE_SHEETS ? "Google Sheets" : "Google Calendar"} API, and share your ${selectedType === CredentialType.GOOGLE_SHEETS ? "sheet" : "calendar"} with the service account email.`}
                    </p>
                    {isEdit && (
                      <p className="text-xs text-muted-foreground">
                        The saved service account is not shown. Fill the fields in again to replace it, or leave them empty to only rename the credential.
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium">Project ID</label>
                    <Input
                      placeholder="my-project-123"
                      value={serviceAccountFields.projectId}
                      onChange={(e) => setServiceAccountFields({ ...serviceAccountFields, projectId: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium">Client Email</label>
                    <Input
                      placeholder="my-service-account@my-project.iam.gserviceaccount.com"
                      value={serviceAccountFields.clientEmail}
                      onChange={(e) => setServiceAccountFields({ ...serviceAccountFields, clientEmail: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium">Private Key</label>
                    <Textarea
                      placeholder={"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"}
                      className="min-h-[120px] font-mono text-xs"
                      value={serviceAccountFields.privateKey}
                      onChange={(e) => setServiceAccountFields({ ...serviceAccountFields, privateKey: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Paste the full private key from your Service Account JSON file.
                    </p>
                  </div>
                </div>
              )}

              {/* API key / Token entry field for Notion, Telegram, and LLMs */}
              {/* Google account: the secret comes from Google's sign-in, not from a field */}
              {isGoogleOAuth && (
                <div className="space-y-3 rounded-md border p-4 bg-muted/20">
                  <h3 className="text-sm font-medium">Google Account</h3>
                  {isEdit ? (
                    <p className="text-xs text-muted-foreground">
                      This Google account is connected. You can rename the
                      credential here; to connect a different account, create
                      a new credential.
                    </p>
                  ) : (
                    <>
                      <p className="text-xs text-muted-foreground">
                        Sign in with Google to let your workflows use Gmail,
                        Google Drive, Google Sheets and Google Calendar for
                        that account. You can remove the access at
                        any time under myaccount.google.com/permissions.
                      </p>
                      <Button type="button" variant="outline" asChild>
                        <a href={`/api/oauth/google/start?name=${encodeURIComponent(form.watch("name") || "")}`}>
                          <Image src="/logos/google.svg" alt="Google" width={16} height={16} />
                          Sign in with Google
                        </a>
                      </Button>
                    </>
                  )}
                  {oauthError && (
                    <p className="text-sm text-destructive">{oauthError}</p>
                  )}
                </div>
              )}

              {/* SSH: server address and login */}
              {isSsh && (
                <div className="space-y-4 rounded-md border p-4 bg-muted/20">
                  <div className="space-y-1">
                    <h3 className="text-sm font-medium">Server Login</h3>
                    <p className="text-xs text-muted-foreground">
                      {isEdit
                        ? "The saved login is not shown. Fill the fields in again to replace it, or leave them empty to only rename the credential."
                        : "Use a user that can only do what your workflows need, not root."}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2 space-y-2">
                      <label className="text-xs font-medium">Host</label>
                      <Input placeholder="server.example.com" value={sshFields.host}
                        onChange={(e) => setSshFields({ ...sshFields, host: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-medium">Port</label>
                      <Input placeholder="22" value={sshFields.port}
                        onChange={(e) => setSshFields({ ...sshFields, port: e.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Username</label>
                    <Input placeholder="deploy" value={sshFields.username}
                      onChange={(e) => setSshFields({ ...sshFields, username: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Authentication</label>
                    <Select
                      value={sshFields.authType}
                      onValueChange={(authType) => setSshFields({ ...sshFields, authType })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="privateKey">Private Key</SelectItem>
                        <SelectItem value="password">Password</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {sshFields.authType === "privateKey" ? (
                    <>
                      <div className="space-y-2">
                        <label className="text-xs font-medium">Private Key</label>
                        <Textarea
                          placeholder={"-----BEGIN OPENSSH PRIVATE KEY-----\n...\n-----END OPENSSH PRIVATE KEY-----"}
                          className="min-h-[120px] font-mono text-xs"
                          value={sshFields.privateKey}
                          onChange={(e) => setSshFields({ ...sshFields, privateKey: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-medium">Passphrase (optional)</label>
                        <Input type="password" value={sshFields.passphrase}
                          onChange={(e) => setSshFields({ ...sshFields, passphrase: e.target.value })} />
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <label className="text-xs font-medium">Password</label>
                      <Input type="password" value={sshFields.password}
                        onChange={(e) => setSshFields({ ...sshFields, password: e.target.value })} />
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Host Key Fingerprint (optional)</label>
                    <Input placeholder="SHA256:..." className="font-mono text-xs" value={sshFields.hostFingerprint}
                      onChange={(e) => setSshFields({ ...sshFields, hostFingerprint: e.target.value })} />
                    <p className="text-xs text-muted-foreground">
                      From <code>ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub</code> on
                      the server. When set, a server showing a different key is refused.
                    </p>
                  </div>
                  {form.formState.errors.value && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.value.message}
                    </p>
                  )}
                </div>
              )}

              {/* YouTube channel: its own Google sign-in, with YouTube's permissions only */}
              {isYoutube && (
                <div className="space-y-3 rounded-md border p-4 bg-muted/20">
                  <h3 className="text-sm font-medium">YouTube Channel</h3>
                  <p className="text-xs text-muted-foreground">
                    {isEdit
                      ? "Reconnect when the channel's access was removed or a node says so; every workflow that uses this credential keeps working."
                      : "Sign in with the Google account of your channel (pick the Brand Account on Google's screen if the channel is one) and allow both YouTube permissions."}
                  </p>
                  <Button type="button" variant="outline" asChild>
                    <a
                      href={
                        isEdit && initialData?.id
                          ? `/api/oauth/youtube/start?credentialId=${encodeURIComponent(initialData.id)}`
                          : `/api/oauth/youtube/start?name=${encodeURIComponent(form.watch("name") || "")}`
                      }
                    >
                      <Image src="/logos/youtube.svg" alt="YouTube" width={16} height={16} />
                      {isEdit ? "Reconnect YouTube" : "Connect YouTube"}
                    </a>
                  </Button>
                  {oauthError && <p className="text-sm text-destructive">{oauthError}</p>}
                </div>
              )}

              {/* LinkedIn account: connected by signing in; renewed with
                  Reconnect, because LinkedIn sign-ins last 60 days */}
              {isLinkedin && (
                <div className="space-y-3 rounded-md border p-4 bg-muted/20">
                  <h3 className="text-sm font-medium">LinkedIn Account</h3>
                  <p className="text-xs text-muted-foreground">
                    {isEdit
                      ? "LinkedIn sign-ins last 60 days. Reconnect renews this one; every workflow that uses it keeps working."
                      : "Sign in to LinkedIn to let your workflows post as you (or, once your app is approved for it, as a Company Page you administer)."}
                  </p>
                  <Button type="button" variant="outline" asChild>
                    <a
                      href={
                        isEdit && initialData?.id
                          ? `/api/oauth/linkedin/start?credentialId=${encodeURIComponent(initialData.id)}`
                          : `/api/oauth/linkedin/start?name=${encodeURIComponent(form.watch("name") || "")}`
                      }
                    >
                      <Image src="/logos/linkedin.svg" alt="LinkedIn" width={16} height={16} />
                      {isEdit ? "Reconnect LinkedIn" : "Connect LinkedIn"}
                    </a>
                  </Button>
                  {oauthError && <p className="text-sm text-destructive">{oauthError}</p>}
                </div>
              )}

              {/* Salesforce account: connected by signing in to the org */}
              {isSalesforce && (
                <div className="space-y-3 rounded-md border p-4 bg-muted/20">
                  <h3 className="text-sm font-medium">Salesforce Account</h3>
                  {isEdit ? (
                    <p className="text-xs text-muted-foreground">
                      This Salesforce org is connected. You can rename the
                      credential here; to connect a different org, create a
                      new credential.
                    </p>
                  ) : (
                    <>
                      <p className="text-xs text-muted-foreground">
                        Sign in to Salesforce to let your workflows read and
                        change records in that org with your permissions.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="outline" asChild>
                          <a href={`/api/oauth/salesforce/start?name=${encodeURIComponent(form.watch("name") || "")}`}>
                            <Image src="/logos/salesforce.svg" alt="Salesforce" width={16} height={16} />
                            Connect Salesforce
                          </a>
                        </Button>
                        <Button type="button" variant="ghost" asChild>
                          <a href={`/api/oauth/salesforce/start?environment=sandbox&name=${encodeURIComponent(form.watch("name") || "")}`}>
                            Connect a sandbox
                          </a>
                        </Button>
                      </div>
                    </>
                  )}
                  {oauthError && (
                    <p className="text-sm text-destructive">{oauthError}</p>
                  )}
                </div>
              )}

              {selectedType !== CredentialType.SMTP && !isGoogleServiceAccountType && !isOAuth && !isSsh && !isS3 && (
                <FormField
                  control={form.control}
                  name="value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{fieldConfig.secretLabel}</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          autoComplete="off"
                          placeholder={
                            isEdit
                              ? "A secret is saved. Leave empty to keep it"
                              : fieldConfig.secretPlaceholder
                          }
                          {...field}
                        />
                      </FormControl>
                      {isEdit && (
                        <p className="text-xs text-muted-foreground">
                          The saved secret is never shown. Type a new one to replace it.
                        </p>
                      )}
                      {fieldConfig.help && (
                        <p className="text-xs text-muted-foreground">
                          {fieldConfig.help}
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {(selectedType === CredentialType.SMTP || isGoogleServiceAccountType) &&
                form.formState.errors.value && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.value.message}
                  </p>
                )}

              <div className="flex gap-4">
                {(isEdit || !isOAuth) && (
                  <Button type="submit" disabled={createCredential.isPending || updateCredential.isPending}>
                    {isEdit ? "Update" : "Create"}
                  </Button>
                )}
                <Button type="button" variant="outline" asChild>
                  <Link href="/credentials" prefetch>Cancel</Link>
                </Button>
              </div>

            </form>
          </Form>
        </CardContent>
      </Card>
    </>
  );
};

export const CredentialView = ({ credentialId }: { credentialId: string }) => {
  const { data: credential } = useSuspenseCredential(credentialId);
  return <CredentialForm initialData={credential} />;
};