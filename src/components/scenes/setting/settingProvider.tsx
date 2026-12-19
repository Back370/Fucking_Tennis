import { useState, type ReactNode } from "react";
import { SettingsContext } from "./settingContext";

type SettingsProviderProps = {
    children: ReactNode;
};

export function SettingsProvider({ children }: SettingsProviderProps) {
    const [volume, setVolume] = useState(50);

    return (
        <SettingsContext.Provider value={{ volume, setVolume }}>
            {children}
        </SettingsContext.Provider>
    );
}