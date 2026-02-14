"use client";

import { motion, AnimatePresence } from "framer-motion";
import { LayoutRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { usePathname } from "next/navigation";
import { useContext, useRef } from "react";

function FrozenRouter(props: { children: React.ReactNode }) {
  const context = useContext(LayoutRouterContext ?? {});
  const frozen = useRef(context).current; // eslint-disable-line

  return (
    <LayoutRouterContext.Provider value={frozen}>
      {props.children}
    </LayoutRouterContext.Provider>
  );
}

const variants = {
  initial: { opacity: 0, x: 0, y: 50 },
  enter: { opacity: 1, x: 0, y: 0 },
  exit: { opacity: 0, x: 0, y: -50 },
};

export default function PageTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  // The `key` is tied to the url using the `usePathname` hook.
  const pathname = usePathname();

  const isDocs = pathname.includes("/docs");
  const animationKey = isDocs ? "docs" : pathname;

  return (
    <AnimatePresence mode="popLayout">
      <motion.div
        key={animationKey}
        initial="initial"
        animate="enter"
        exit="exit"
        variants={variants}
        transition={{ type: "spring", bounce: 0, duration: 0.5 }}
        className="min-h-full"
      >
        <FrozenRouter key={pathname}>{children}</FrozenRouter>
      </motion.div>
    </AnimatePresence>
  );
}
