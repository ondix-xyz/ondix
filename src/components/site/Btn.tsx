import Link from "next/link";

/* The shot's buttons: thin lime outline, lime fill with bracket corners ("solid"), dark fill on lime ("dark"), dark outline on lime. */
type Props = {
  href?: string;
  children: React.ReactNode;
  variant?: "" | "solid" | "dark" | "line-dark";
  size?: "" | "sm";
  onClick?: () => void;
  disabled?: boolean;
  testid?: string;
  external?: boolean;
  type?: "button" | "submit";
};

export function Btn({ href, children, variant = "", size = "", onClick, disabled, testid, external, type = "button" }: Props) {
  const cls = `btn ${variant} ${size}`;
  if (href && external)
    return (
      <a className={cls} href={href} target="_blank" rel="noreferrer" data-testid={testid}>
        {children}
      </a>
    );
  if (href)
    return (
      <Link className={cls} href={href} data-testid={testid}>
        {children}
      </Link>
    );
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled} data-testid={testid}>
      {children}
    </button>
  );
}
