import { Box, Typography } from "@mui/material";
import { StorefrontOutlined } from "@mui/icons-material";
import React from "react";
import BusinessAvatar from "../pages/home/components/BusinessAvatar";
import DescriptionInfo from "../pages/home/components/DescriptionInfo";
import AttributesInfo from "../pages/home/components/AttributesInfo";
import SocialMediaInfo from "../pages/home/components/SocialMediaInfo";
import { LocationEntryValue } from "../pages/home/components/LocationsModal";
import { ChannelsByKey } from "../types/channel";
import type { AnalyticsActionType } from "../analytics/types";

interface BusinessProfilePanelAttribute {
  id: number;
  name: string;
}

interface BusinessProfilePanelProps {
  name: string;
  categoriesText: string;
  photo: unknown;
  description: string;
  attributes: BusinessProfilePanelAttribute[];
  socialMedia: ChannelsByKey;
  locations: LocationEntryValue[];
  /** Tipo de cuenta persistido durante el onboarding. */
  businessType?: string;
  /** Public/read-only rendering: hides every empty-state "Agrega..." CTA. */
  readOnly?: boolean;
  /** Replaces the plain avatar (e.g. admin's upload-overlay wrapper). */
  avatarSlot?: React.ReactNode;
  /** Rendered below the description/attributes block (e.g. admin's ProfileActionsRow). */
  actionsSlot?: React.ReactNode;
  /** Rendered between the avatar block and the social-media row (e.g. admin's
   * "Completa el perfil de tu negocio" nudge). Never used on the public page. */
  nudgeSlot?: React.ReactNode;
  /** Rendered beside the business name (e.g. admin's compact edit icon). The
   * public profile never passes it. */
  titleActionSlot?: React.ReactNode;
  onOpenDescription?: () => void;
  onOpenAttributes?: () => void;
  onEmptySocialMedia?: () => void;
  /** Opcional (solo páginas públicas): aviso previo a abrir ubicación o un
   * canal externo. Este componente no conoce el tracker. */
  onExternalAction?: (action: AnalyticsActionType) => void;
}

const BusinessProfilePanel: React.FC<BusinessProfilePanelProps> = ({
  name,
  categoriesText,
  photo,
  description,
  attributes,
  socialMedia,
  locations,
  businessType,
  readOnly = false,
  avatarSlot,
  actionsSlot,
  nudgeSlot,
  titleActionSlot,
  onOpenDescription = () => {},
  onOpenAttributes = () => {},
  onEmptySocialMedia = () => {},
  onExternalAction,
}) => {
  return (
    <Box display="flex" flexDirection="column" gap={{ xs: "18px", md: 6 }}>
      {/* Datos principales del negocio (avatar, nombre, categoría, tipo de cuenta) */}
      <Box display="flex" flexDirection="column" alignItems="center" gap={1}>
        {avatarSlot ?? <BusinessAvatar photo={photo} size={100} />}
        <Box display="flex" justifyContent="center" width="100%" mt={1}>
          {/* El nombre queda centrado; la acción (si hay) cuelga a su derecha
              sin desplazarlo. El margen reservado evita que se salga del bloque. */}
          <Box
            sx={{
              position: "relative",
              maxWidth: titleActionSlot ? "calc(100% - 80px)" : "100%",
            }}
          >
            <Typography
              variant="h3"
              sx={{ fontSize: "18px", fontWeight: 500, textAlign: "center" }}
            >
              {name}
            </Typography>
            {titleActionSlot && (
              <Box
                sx={{
                  position: "absolute",
                  left: "calc(100% + 8px)",
                  top: "50%",
                  transform: "translateY(-50%)",
                  display: "flex",
                }}
              >
                {titleActionSlot}
              </Box>
            )}
          </Box>
        </Box>
        <Typography variant="body2">{categoriesText}</Typography>
        <Box display="flex" alignItems="center" gap={0.5}>
          <StorefrontOutlined sx={{ fontSize: 14, color: "primary.main" }} />
          <Typography sx={{ fontSize: 12, color: "primary.main", fontWeight: 400 }}>
            {businessType === "entrepreneur" ? "Emprendedor" : "Negocio"}
          </Typography>
        </Box>
      </Box>
      {nudgeSlot}
      {/* Redes sociales */}
      <SocialMediaInfo
        socialMedia={socialMedia}
        locations={locations}
        businessName={name}
        onEmptyState={onEmptySocialMedia}
        readOnly={readOnly}
        onExternalAction={onExternalAction}
      />
      <Box display="flex" flexDirection="column" gap={2}>
        {/* Descripción */}
        <DescriptionInfo
          description={description}
          onOpen={onOpenDescription}
          readOnly={readOnly}
        />
        {/* Atributos */}
        <AttributesInfo
          attributes={attributes}
          onOpen={onOpenAttributes}
          readOnly={readOnly}
        />
      </Box>
      {actionsSlot}
    </Box>
  );
};

export default BusinessProfilePanel;
