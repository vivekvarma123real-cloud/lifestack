import styles from "./LifeStackLogo.module.css";

type LogoProps = {
  variant?: "full" | "wordmark" | "icon";
  compactOnMobile?: boolean;
};

/** The original artwork is shared by all variants. Parents can set --logo-height. */
export function LifeStackLogo({ variant = "wordmark", compactOnMobile = false }: LogoProps) {
  return <span role="img" aria-label={variant === "full" ? "LifeStack — Plan, Track, Build, Grow" : "LifeStack"}
    className={styles.logo} data-variant={variant} data-compact-mobile={compactOnMobile}>
    {variant !== "icon" && <>
      <span className={styles.letters}/>
      {variant === "full" && <span className={styles.tagline}/>}
    </>}
  </span>;
}
