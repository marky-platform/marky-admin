import { Box, BoxProps } from "@mui/material";
import type { Theme } from "@mui/material/styles";
import type { SxProps } from "@mui/system";

interface ThemeIllustrationProps extends Omit<BoxProps, "component"> {
  src: string;
  alt: string;
}

/**
 * Keeps transparent, mostly black illustrations readable in dark mode while
 * preserving their original alpha channel and light-mode appearance.
 */
const ThemeIllustration: React.FC<ThemeIllustrationProps> = ({
  sx,
  ...props
}) => {
  const illustrationSx: SxProps<Theme> = [
    { display: "block" },
    ...(Array.isArray(sx) ? sx : [sx]),
    (theme) =>
      theme.applyStyles("dark", {
        filter: "url(#marky-dark-illustration-contrast)",
      }),
  ];

  return <Box component="img" sx={illustrationSx} {...props} />;
};

export default ThemeIllustration;
