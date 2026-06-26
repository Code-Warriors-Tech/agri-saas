"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { FiMessageCircle, FiX } from "react-icons/fi";
import { Button } from "./Button";
import { useAuth } from "./AuthProvider";
import { useLanguage } from "./LanguageSelector";
import { canAccess } from "../lib/permissions";

type ChatMessage = {
  role: "assistant" | "user";
  content: string;
};

export function CustomerAssistant() {
  const { user } = useAuth();
  const { t, locale } = useLanguage();
  const canUseAssistant = canAccess(user?.role, "canUseChatAssistant");
  const [isOpen, setIsOpen] = useState(false);
  const starterMessages = useMemo<ChatMessage[]>(
    () => [{ role: "assistant", content: t("assistant.greeting") }],
    [t],
  );
  const [messages, setMessages] = useState<ChatMessage[]>(starterMessages);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const quickPrompts = useMemo(
    () => [t("assistant.prompt.farms"), t("assistant.prompt.crops"), t("assistant.prompt.subscription")],
    [t],
  );

  useEffect(() => {
    setMessages([{ role: "assistant", content: t("assistant.greeting") }]);
  }, [t]);

  async function sendMessage(message: string) {
    const trimmed = message.trim();

    if (!trimmed || isSending) {
      return;
    }

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages, locale }),
      });

      if (!response.ok) {
        throw new Error("Chat request failed");
      }

      const data = (await response.json()) as { reply?: string };
      setMessages([
        ...nextMessages,
        { role: "assistant", content: data.reply ?? t("assistant.error.noResponse") },
      ]);
    } catch {
      setMessages([
        ...nextMessages,
        { role: "assistant", content: t("assistant.error.trouble") },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function openAssistant() {
    setIsOpen(true);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  if (!canUseAssistant) {
    return null;
  }

  return (
    <div className="assistant">
      {isOpen ? (
        <section className="assistant-panel" aria-label={t("assistant.title")}>
          <header className="assistant-header">
            <div>
              <strong>{t("assistant.title")}</strong>
              <span>{t("assistant.statusOnline")}</span>
            </div>
            <Button variant="icon" type="button" onClick={() => setIsOpen(false)} aria-label={t("assistant.closeAria")}>
              <FiX aria-hidden="true" />
            </Button>
          </header>

          <div className="assistant-messages" aria-live="polite">
            {messages.map((message, index) => (
              <div className={`assistant-message ${message.role === "assistant" ? "bot" : "user"}`} key={`${message.role}-${index}`}>
                {message.content}
              </div>
            ))}
            {isSending ? <div className="assistant-message bot">{t("assistant.thinking")}</div> : null}
          </div>

          <div className="assistant-prompts">
            {quickPrompts.map((prompt) => (
              <Button variant="prompt" type="button" key={prompt} onClick={() => void sendMessage(prompt)}>
                {prompt}
              </Button>
            ))}
          </div>

          <form className="assistant-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t("assistant.inputPlaceholder")}
              aria-label={t("assistant.inputPlaceholder")}
            />
            <Button variant="primary" type="submit" disabled={isSending || !input.trim()}>
              {t("assistant.send")}
            </Button>
          </form>
        </section>
      ) : (
        <Button variant="launcher" type="button" onClick={openAssistant} aria-label={t("assistant.openAria")}>
          <FiMessageCircle aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
