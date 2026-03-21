import { useCallback, useMemo, useState } from "react";
import { useConversation } from "@elevenlabs/react";
import { MessageCircle, PhoneIcon, PhoneOffIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { env } from "@/env";
import { Link } from "react-router-dom";
import { paths } from "@/paths";

const AGENT_ID = env.VITE_AGENT_ID;

type AgentState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "disconnecting"
  | null;

const generatePhoneNumber = () => {
  return `0376${Math.floor(100000 + Math.random() * 900000)}`;
};

export const CallPage: React.FC = () => {
  const [agentState, setAgentState] = useState<AgentState>("disconnected");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string>(generatePhoneNumber());

  const conversation = useConversation({
    onConnect: () => console.log("Connected to agent"),
    onDisconnect: () => console.log("Disconnected from agent"),
    onError: error => {
      console.error("Conversation error:", error);
      setAgentState("disconnected");
    },
  });

  const startConversation = useCallback(async () => {
    try {
      setErrorMessage(null);
      await navigator.mediaDevices.getUserMedia({ audio: true });
      await conversation.startSession({
        agentId: AGENT_ID,
        connectionType: "webrtc",
        onStatusChange: status => setAgentState(status.status),
        dynamicVariables: {
          phone_number: phoneNumber,
        },
      });
    } catch (error) {
      console.error("Error starting conversation:", error);
      setAgentState("disconnected");
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        setErrorMessage(
          "Vui lòng cấp quyền sử dụng microphone trong trình duyệt.",
        );
      }
    }
  }, [conversation]);

  const handleCallToggle = useCallback(() => {
    if (agentState === "disconnected" || agentState === null) {
      setAgentState("connecting");
      startConversation();
    } else if (agentState === "connected") {
      conversation.endSession();
      setAgentState("disconnected");
    }
  }, [agentState, conversation, startConversation]);

  const isCallActive = agentState === "connected";
  const isTransitioning =
    agentState === "connecting" || agentState === "disconnecting";

  const isValidPhoneNumber = useMemo(() => {
    return (
      (phoneNumber.length === 10 || phoneNumber.length === 11) &&
      phoneNumber.startsWith("0") &&
      phoneNumber.match(/^[0-9]+$/)
    );
  }, [phoneNumber]);

  return (
    <div className="flex items-center justify-center bg-accent">
      <div className="w-full h-screen flex justify-between max-w-lg md:border-x flex-col items-center gap-6 p-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-2xl font-semibold">Gọi khẩn cấp SOS</h1>
          {errorMessage ? (
            <p className="text-sm text-destructive">{errorMessage}</p>
          ) : agentState === "disconnected" || agentState === null ? (
            <p className="text-base text-muted-foreground">
              Nhấn để bắt đầu cuộc gọi
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "size-2 rounded-full transition-all duration-300",
                  agentState === "connected" && "bg-green-500",
                  isTransitioning && "animate-pulse bg-primary/60",
                )}
              />
              <span className="text-sm capitalize">
                {isTransitioning ? (
                  agentState
                ) : (
                  <span className="text-green-600">Đã kết nối</span>
                )}
              </span>
            </div>
          )}
          <div className="flex justify-center items-center flex-col mt-6">
            <div className="text-sm text-muted-foreground">
              Số điện thoại của bạn
            </div>
            <input
              placeholder="Số điện thoại"
              type="tel"
              value={phoneNumber}
              onChange={e => setPhoneNumber(e.target.value)}
              className="text-4xl font-semibold w-full max-w-sm text-center mt-2"
            />
          </div>
        </div>

        <div className="pb-10 grid grid-cols-[80px_1fr_80px] items-center">
          <div>
            <Link target="_blank" to={paths.chat()}>
              <Button className="rounded-full size-14!" variant="outline">
                <MessageCircle className="size-6" />
              </Button>
            </Link>
          </div>
          <div className="relative w-fit">
            {isTransitioning && (
              <div className="bg-neutral-300 absolute animate-ping size-20 rounded-full"></div>
            )}
            <Button
              onClick={handleCallToggle}
              disabled={isTransitioning || !isValidPhoneNumber}
              size="icon-xl"
              variant={isCallActive ? "destructive" : "default"}
              className="size-20! rounded-full"
            >
              {isTransitioning ? (
                <Spinner className="size-9" />
              ) : isCallActive ? (
                <PhoneOffIcon className="size-9" />
              ) : (
                <PhoneIcon className="size-9" />
              )}
            </Button>
          </div>
          <div></div>
        </div>
      </div>
    </div>
  );
};

export default CallPage;
