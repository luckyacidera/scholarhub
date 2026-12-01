import { useTheme } from "../../../app/useTheme";

type Props = { variant: "landing" | "login" };
type Theme = "light" | "dark";

// Keep each detached phone and floating object as its own image layer.

const objectPositions = {
  landing: {
    light: [{ x: -60, y: 421, width: 451, height: 451 }, { x: 805, y: 450, width: 368, height: 368 }, { x: 775, y: 891, width: 353, height: 353 }],
    dark: [{ x: -60, y: 410, width: 440, height: 440 }, { x: 805, y: 450, width: 368, height: 368 }, { x: 775, y: 891, width: 360, height: 360 }],
  },
  login: {
    light: [{ x: -60, y: 180, width: 550, height: 550 }, { x: 790, y: 625, width: 330, height: 180 }],
    dark: [{ x: -60, y: 180, width: 550, height: 550 }, { x: 790, y: 625, width: 330, height: 180 }],
  },
} as const;
export function PhoneArtwork({ variant }: Props) {
  const { dark } = useTheme();
  const label = variant === "landing"
    ? "ScholarHub scholarship browsing phone with floating checklist and bookmark objects"
    : "ScholarHub tracked scholarship phone with floating checklist and bookmark objects";

  function artwork(theme: Theme) {
    const source = `/images/${variant}-${theme}.png`;
    const objects = objectPositions[variant][theme];
    const object = (number: number) => {
      const position = objects[number - 1];
      return <g className={`public-phone-art__float public-phone-art__float--${["one", "two", "three"][number - 1]}`}>
        <image href={`/images/${variant}-obj${number}-${theme}.png`} {...position} preserveAspectRatio="none" />
      </g>;
    };
    return <g key={theme} className={`public-phone-art__theme public-phone-art__theme--${theme}`}>
      {object(1)}
      <image href={source} width="1122" height="1402" />
      {object(2)}
      {variant === "landing" && object(3)}
    </g>;
  }

  return <figure className={`public-phone-art public-phone-art--${variant} m-0 w-full`} data-theme={dark ? "dark" : "light"} role="img" aria-label={label}>
    <svg className="public-phone-art__stage" viewBox="0 0 1122 1402" width="1122" height="1402" aria-hidden="true" focusable="false">
      {artwork("light")}
      {artwork("dark")}
    </svg>
    <figcaption className="sr-only">Illustrative product preview with sample scholarship information.</figcaption>
  </figure>;
}
