// Display names for node types whose name is not just the type in title case
const NODE_LABELS: Record<string, string> = {
    INITIAL: "Start",
    STICKY_NOTE: "Sticky Note",
    DATA_TABLE: "Data Table",
    IMAGE_GENERATION: "Image Generation",
    HTTP_REQUEST: "HTTP Request",
    AI_AGENT: "AI Agent",
    AI_AGENT_TOOL: "AI Agent Tool",
    OPENAI: "OpenAI",
    DEEPSEEK: "DeepSeek",
    BUFFER_MEMORY: "Memory",
    CODE: "JavaScript Code",
    IF: "IF",
    EMAIL_SEND: "Email",
    DATE_TIME: "Date & Time",
    GITHUB: "GitHub",
    WHATSAPP: "WhatsApp",
    GOOGLE_FORM_TRIGGER: "Google Form Trigger",
    WHATSAPP_TRIGGER: "WhatsApp Trigger",
    SOCIAL_POST: "Instagram / Facebook Post",
    EXECUTE_WORKFLOW_TRIGGER: "When Executed by Another Workflow",
    RESPOND_TO_WEBHOOK: "Respond to Webhook",
    STOP_AND_ERROR: "Stop and Error",
    APPROVAL: "Send and Wait for Approval",
    ANALYZE_DOCUMENT: "Analyze Image / Document",
    WEBHOOK_RESPONSE: "Webhook Callback",
    MCP_CLIENT_TOOL: "MCP Client",
    MCP_SERVER_TRIGGER: "MCP Server Trigger",
    HUBSPOT: "HubSpot",
    WOOCOMMERCE: "WooCommerce",
    WOOCOMMERCE_TRIGGER: "WooCommerce Trigger",
    WORDPRESS: "WordPress",
    GOOGLE_SEARCH_CONSOLE: "Google Search Console",
    LINKEDIN: "LinkedIn",
    S3_STORAGE: "S3 Storage",
    YOUTUBE: "YouTube",
    RENDER_VIDEO: "Render Video",
    REDDIT: "Reddit",
    HUNTER: "Hunter.io",
    SSH: "SSH",
    PDF_GENERATOR: "PDF Generator",
    CONVERT_TO_FILE: "Convert to File",
    EXTRACT_FROM_FILE: "Extract from File",
    RSS_READ: "RSS Read",
    RSS_FEED_TRIGGER: "RSS Feed Trigger",
    MYSQL: "MySQL",
    SENDGRID: "SendGrid",
    READ_WEB_PAGE: "Read Web Page",
    BROWSER: "Browser",
};

// "MANUAL_TRIGGER" -> "Manual Trigger", "AI_AGENT" -> "AI Agent"
export const getNodeLabel = (nodeType?: string | null): string => {
    if (!nodeType) return "Node";

    return (
        NODE_LABELS[nodeType] ??
        nodeType
            .toLowerCase()
            .split("_")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ")
    );
};
