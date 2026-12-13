import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import SvgIcon, { SvgIconProps } from "@mui/material/SvgIcon";
import React from "react";
import { ReactComponent as AdvanceOrderSvg } from "../assets/icons/business-attributes/advance-order.svg";
import { ReactComponent as CoworkingSvg } from "../assets/icons/business-attributes/coworking.svg";
import { ReactComponent as CustomizableSvg } from "../assets/icons/business-attributes/customizable.svg";
import { ReactComponent as DeliverySvg } from "../assets/icons/business-attributes/delivery.svg";
import { ReactComponent as DigitalPaymentSvg } from "../assets/icons/business-attributes/digital-payment.svg";
import { ReactComponent as EventsCateringSvg } from "../assets/icons/business-attributes/events-catering.svg";
import { ReactComponent as MadeToOrderSvg } from "../assets/icons/business-attributes/made-to-order.svg";
import { ReactComponent as OwnProductionSvg } from "../assets/icons/business-attributes/own-production.svg";
import { ReactComponent as ParkingSvg } from "../assets/icons/business-attributes/parking.svg";
import { ReactComponent as PetFriendlySvg } from "../assets/icons/business-attributes/pet-friendly.svg";
import { ReactComponent as PickupLocationSvg } from "../assets/icons/business-attributes/pickup-location.svg";
import { ReactComponent as PosSvg } from "../assets/icons/business-attributes/pos.svg";
import { ReactComponent as ReservationsSvg } from "../assets/icons/business-attributes/reservations.svg";
import { ReactComponent as ValetParkingSvg } from "../assets/icons/business-attributes/valet-parking.svg";
import { ReactComponent as WifiSvg } from "../assets/icons/business-attributes/wifi.svg";

export type AttributeIcon = React.ElementType<SvgIconProps>;

// Los SVG usan currentColor y heredan tamaño y color como un ícono de MUI.
const fromSvg = (
  Svg: React.FunctionComponent<React.SVGProps<SVGSVGElement>>,
): AttributeIcon =>
  function BusinessAttributeIcon(props: SvgIconProps) {
    return <SvgIcon component={Svg} inheritViewBox {...props} />;
  };

// Las claves son `BranchAttribute.ICON_KEY_CHOICES` del backend. El catálogo
// (qué atributos existen y para quién) vive solo en Django.
const BUSINESS_ATTRIBUTE_ICONS: Record<string, AttributeIcon> = {
  wifi: fromSvg(WifiSvg),
  parking: fromSvg(ParkingSvg),
  "valet-parking": fromSvg(ValetParkingSvg),
  "pet-friendly": fromSvg(PetFriendlySvg),
  coworking: fromSvg(CoworkingSvg),
  delivery: fromSvg(DeliverySvg),
  "in-store-pickup": fromSvg(PickupLocationSvg),
  "digital-payment": fromSvg(DigitalPaymentSvg),
  reservations: fromSvg(ReservationsSvg),
  "made-to-order": fromSvg(MadeToOrderSvg),
  "advance-order": fromSvg(AdvanceOrderSvg),
  pickup: fromSvg(PickupLocationSvg),
  "events-catering": fromSvg(EventsCateringSvg),
  customizable: fromSvg(CustomizableSvg),
  pos: fromSvg(PosSvg),
  "own-production": fromSvg(OwnProductionSvg),
};

export const FALLBACK_ATTRIBUTE_ICON: AttributeIcon = CheckCircleRounded;

export const getBusinessAttributeIcon = (iconKey?: string): AttributeIcon =>
  iconKey && Object.prototype.hasOwnProperty.call(BUSINESS_ATTRIBUTE_ICONS, iconKey)
    ? BUSINESS_ATTRIBUTE_ICONS[iconKey]
    : FALLBACK_ATTRIBUTE_ICON;
