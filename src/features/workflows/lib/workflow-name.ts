// A workflow's name: one rule for the rename dialog, the editor's title and
// the server. Pure, so it can be tested without a database.
import z from "zod";

export const MAX_WORKFLOW_NAME = 200;

export const workflowNameSchema = z
  .string()
  .trim()
  .min(1, "The workflow needs a name")
  .max(MAX_WORKFLOW_NAME, `A workflow name is at most ${MAX_WORKFLOW_NAME} characters`);
