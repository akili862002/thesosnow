import { createContext, useContext, useState } from "react";
import { Marker } from "../../app.context";

export type Mode = "idle" | "draw-path" | "zone-select";

const ToolbarContext = createContext<{
  mode: Mode;
  setMode: (mode: Mode) => void;
  cancelDrawing: () => void;

  selectedMarker: Marker | null;
  setSelectedMarker: (marker: Marker | null) => void;
}>(null as any);

export const useToolbarContext = () => {
  return useContext(ToolbarContext);
};

export const ToolbarProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [mode, setMode] = useState<Mode>("idle");
  const [selectedMarker, setSelectedMarker] = useState<Marker | null>(null);

  const cancelDrawing = () => {
    setMode("idle");
  };

  return (
    <ToolbarContext.Provider
      value={{
        mode,
        setMode,
        cancelDrawing,
        selectedMarker,
        setSelectedMarker,
      }}
    >
      {children}
    </ToolbarContext.Provider>
  );
};
