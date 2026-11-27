"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NAV } from "@/config/nav";
import { Wordmark } from "@/components/site/Mark";
import { CloseIcon, MenuIcon } from "@/components/site/Icons";
import { NavWallet } from "@/components/wallet/WalletButton";
import { CaBox } from "@/components/site/CaCopy";
import { useFocusTrap } from "@/components/site/useFocusTrap";
import { Btn } from "@/components/site/Btn";

/* The shot's header: lime wordmark left, plain links centred, an outline button and a bracketed lime button right. */
export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="hd">
        <div className="wrap hd-bar">
          <Link href="/" aria-label="Ondix home" className="justify-self-start">
            <Wordmark size={22} />
          </Link>
          <nav aria-label="Main" className="hd-nav">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={path === n.href || path.startsWith(`${n.href}/`) ? "page" : undefined}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex min-w-0 items-center justify-self-end gap-3">
            <NavWallet label="Connect" />
            <span className="hidden xl:inline-flex">
              <Btn href="/rerun" variant="solid" size="sm">
                Rerun a claim
              </Btn>
            </span>
            <button type="button" className="iconbtn min-[1061px]:hidden" aria-label="Open the menu" aria-expanded={open} onClick={() => setOpen(true)} data-testid="menu-open">
              <MenuIcon size={18} />
            </button>
          </div>
        </div>
        <span className="hd-progress" aria-hidden="true" />
      </header>
      {open ? <MobileMenu onClose={() => setOpen(false)} path={path} /> : null}
    </>
  );
}

function MobileMenu({ onClose, path }: { onClose: () => void; path: string }) {
  const trap = useRef<HTMLDivElement>(null);
  useFocusTrap(trap, true, onClose);
  return createPortal(
    <div className="hd-menu" role="dialog" aria-modal="true" aria-label="Menu" ref={trap} data-testid="menu">
      <div className="wrap flex h-[64px] items-center justify-between">
        <Wordmark size={22} />
        <button type="button" className="iconbtn" aria-label="Close the menu" onClick={onClose}>
          <CloseIcon size={16} />
        </button>
      </div>
      <nav className="wrap mt-2" aria-label="Main">
        {[{ href: "/", label: "Home" }, ...NAV, { href: "/register", label: "Register" }].map((n) => (
          <Link key={n.href} href={n.href} onClick={onClose} className="big" aria-current={path === n.href ? "page" : undefined}>
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="wrap mt-8 grid gap-4 pb-10">
        <CaBox testid="menu-ca" />
      </div>
    </div>,
    document.body,
  );
}
