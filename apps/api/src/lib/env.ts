import "dotenv/config";

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`missing required env: ${name}`);
  }
  return value;
}

export const env = {
  PORT: Number(process.env.PORT ?? 3000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  ANTHROPIC_BASE_URL: process.env.ANTHROPIC_BASE_URL ?? "",
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY ?? "",
  LLM_MODEL: process.env.LLM_MODEL ?? "",
  IMAGE_MODEL: process.env.IMAGE_MODEL ?? process.env.LLM_MODEL ?? "",
  IMAGE_BASE_URL:
    process.env.IMAGE_BASE_URL ?? process.env.ANTHROPIC_BASE_URL ?? "",
  IMAGE_API_KEY:
    process.env.IMAGE_API_KEY ?? process.env.ANTHROPIC_API_KEY ?? "",

  requireAnthropicKey(): string {
    return required("ANTHROPIC_API_KEY", this.ANTHROPIC_API_KEY);
  },

  requireImageKey(): string {
    return required("IMAGE_API_KEY", this.IMAGE_API_KEY);
  },

  requireImageBaseUrl(): string {
    return required("IMAGE_BASE_URL", this.IMAGE_BASE_URL);
  },

  requireImageModel(): string {
    return required("IMAGE_MODEL", this.IMAGE_MODEL);
  },
};
