import { useCallback, useMemo, useState } from "react";
import { useConversation } from "@elevenlabs/react";
import { SendIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { env } from "@/env";

const AGENT_ID = env.VITE_AGENT_ID;

type AgentState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "disconnecting"
  | null;

type ChatMessage = {
  id: string;
  role: "user" | "ai";
  text: string;
};

const getMessageText = (message: unknown) => {
  if (!message || typeof message !== "object") {
    return null;
  }

  const messageValue = (message as { message?: unknown }).message;
  if (typeof messageValue === "string" && messageValue.trim().length > 0) {
    return messageValue;
  }

  const textValue = (message as { text?: unknown }).text;
  if (typeof textValue === "string" && textValue.trim().length > 0) {
    return textValue;
  }

  return null;
};

const getMessageSource = (message: unknown): "user" | "ai" | null => {
  if (!message || typeof message !== "object") {
    return null;
  }

  const source = (message as { source?: unknown }).source;
  if (source === "user" || source === "ai") {
    return source;
  }

  const role = (message as { role?: unknown }).role;
  if (role === "user" || role === "ai") {
    return role;
  }

  return null;
};

const generatePhoneNumber = () => {
  return `0376${Math.floor(100000 + Math.random() * 900000)}`;
};

export const ChatPage: React.FC = () => {
  const [agentState, setAgentState] = useState<AgentState>("disconnected");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string>(generatePhoneNumber());
  const [submittedPhoneNumber, setSubmittedPhoneNumber] = useState<string>("");
  const [hasEnteredPhoneNumber, setHasEnteredPhoneNumber] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const conversation = useConversation({
    onConnect: () => console.log("Connected to agent"),
    onDisconnect: () => console.log("Disconnected from agent"),
    onMessage: message => {
      const text = getMessageText(message);
      const source = getMessageSource(message);
      if (!text || source !== "ai") {
        return;
      }

      setMessages(previous => [
        ...previous,
        {
          id: `${Date.now()}-ai-${previous.length}`,
          role: "ai",
          text,
        },
      ]);
    },
    onError: error => {
      console.error("Conversation error:", error);
      setAgentState("disconnected");
    },
  });

  const startConversation = useCallback(
    async (phone: string) => {
      try {
        setErrorMessage(null);
        await conversation.startSession({
          agentId: AGENT_ID,
          connectionType: "websocket",
          textOnly: true,
          onStatusChange: status => setAgentState(status.status),
          dynamicVariables: {
            phone_number: phone,
          },
        });
        setSubmittedPhoneNumber(phone);
        setHasEnteredPhoneNumber(true);
        setMessages([
          {
            id: "system-welcome",
            role: "ai",
            text: "Xin chào! Tôi là trợ lý SOS AI. Tôi có thể giúp gì cho bạn?",
          },
        ]);
      } catch (error) {
        console.error("Error starting conversation:", error);
        setAgentState("disconnected");
        setErrorMessage("Không thể kết nối trợ lý AI lúc này. Vui lòng thử lại.");
      }
    },
    [conversation],
  );

  const isValidPhoneNumber = useMemo(() => {
    return (
      (phoneNumber.length === 10 || phoneNumber.length === 11) &&
      phoneNumber.startsWith("0") &&
      phoneNumber.match(/^[0-9]+$/)
    );
  }, [phoneNumber]);

  const handlePhoneSubmit = useCallback(() => {
    if (!isValidPhoneNumber || agentState === "connecting") {
      return;
    }

    setAgentState("connecting");
    void startConversation(phoneNumber);
  }, [agentState, isValidPhoneNumber, phoneNumber, startConversation]);

  const handleSendMessage = useCallback(() => {
    const nextMessage = chatInput.trim();
    if (!nextMessage || agentState !== "connected") {
      return;
    }

    conversation.sendUserMessage(nextMessage);
    setMessages(previous => [
      ...previous,
      {
        id: `${Date.now()}-user-${previous.length}`,
        role: "user",
        text: nextMessage,
      },
    ]);
    setChatInput("");
  }, [agentState, chatInput, conversation]);

  const handleEndChat = useCallback(async () => {
    await conversation.endSession();
    setAgentState("disconnected");
  }, [conversation]);

  const isTransitioning =
    agentState === "connecting" || agentState === "disconnecting";
  const isConnected = agentState === "connected";

  return (
    <div className="flex items-center justify-center bg-accent">
      <div className="w-full h-screen flex justify-between max-w-lg md:border-x flex-col items-center gap-6 p-8">
        <div className="flex flex-col w-full items-center gap-2 text-center">
          <h1 className="text-2xl font-semibold">Nhắn tin với SOS AI</h1>
          {errorMessage ? (
            <p className="text-sm text-destructive">{errorMessage}</p>
          ) : !hasEnteredPhoneNumber ? (
            <p className="text-base text-muted-foreground">
              Nhập số điện thoại để bắt đầu nhắn tin với AI
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "size-2 rounded-full transition-all duration-300",
                  isConnected && "bg-green-500",
                  isTransitioning && "animate-pulse bg-primary/60",
                )}
              />
              <span className="text-sm capitalize">
                {isTransitioning ? (
                  agentState
                ) : (
                  <span className={cn(isConnected && "text-green-600")}>
                    {isConnected ? "Đã kết nối" : "Mất kết nối"}
                  </span>
                )}
              </span>
            </div>
          )}

          {!hasEnteredPhoneNumber ? (
            <div className="w-full max-w-sm mt-8 space-y-3">
              <div className="text-sm text-muted-foreground text-left">
                Số điện thoại của bạn
              </div>
              <Input
                nativeInput
                placeholder="0376xxxxxx"
                type="tel"
                value={phoneNumber}
                onChange={e => setPhoneNumber(e.target.value)}
              />
              <Button
                onClick={handlePhoneSubmit}
                disabled={!isValidPhoneNumber || isTransitioning}
                className="w-full"
              >
                {isTransitioning ? <Spinner className="size-5" /> : "Tiếp tục"}
              </Button>
            </div>
          ) : (
            <div className="w-full mt-6 flex-1 min-h-0 flex flex-col gap-3">
              <div className="text-xs text-muted-foreground text-left">
                Đang chat với tư cách: {submittedPhoneNumber}
              </div>
              <div className="rounded-lg border bg-background flex-1 min-h-[60vh]">
                <ScrollArea className="h-full">
                  <div className="p-4 flex flex-col gap-3">
                    {messages.map(message => (
                      <div
                        key={message.id}
                        className={cn(
                          "max-w-[85%] rounded-2xl px-4 py-2 text-sm",
                          message.role === "user"
                            ? "ml-auto bg-primary text-primary-foreground text-right"
                            : "mr-auto bg-muted text-foreground text-left",
                        )}
                      >
                        {message.text}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
              <form
                className="flex w-full gap-2"
                onSubmit={event => {
                  event.preventDefault();
                  handleSendMessage();
                }}
              >
                <Input
                  nativeInput
                  value={chatInput}
                  onChange={event => setChatInput(event.target.value)}
                  placeholder={
                    isConnected ? "Nhập tin nhắn..." : "Đang kết nối lại..."
                  }
                  disabled={!isConnected}
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!isConnected || !chatInput.trim()}
                >
                  <SendIcon />
                </Button>
              </form>
              <Button
                variant="outline"
                onClick={() => void handleEndChat()}
                disabled={isTransitioning}
              >
                Kết thúc chat
              </Button>
            </div>
          )}
        </div>

        <div className="flex pb-2 justify-center items-center">
          <div className="text-xs text-muted-foreground">
            {hasEnteredPhoneNumber
              ? "Bạn có thể bắt đầu nhắn tin với AI."
              : "Cần nhập số điện thoại trước khi chat."}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
