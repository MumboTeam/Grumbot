import { Metadata } from "next";
import ThemeSwitch from "../components/ThemeSwitch";

export const metadata: Metadata = {
  title: "Settings",
};

export default function Settings() {
  return <ThemeSwitch />;
}
