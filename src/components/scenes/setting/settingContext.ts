import { createContext } from "react";

export type SettingsContextType = {
    volume: number;
    setVolume: (volume: number) => void;
};

export const SettingsContext = createContext<SettingsContextType>({
    volume: 50,
    setVolume: () => {}
});