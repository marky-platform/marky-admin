import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import CollectionsIcon from "@mui/icons-material/Collections";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import { useFormikContext } from "formik";
import React from "react";
import ImageCropModal from "../../../components/ImageCropModal";
import { useImageCropper } from "../../../hooks/useImageCropper";
import { Product } from "../../../types/product";
import { validateMedia } from "../../../utils/mediaValidation";
import { getVideoCodecError } from "../../../utils/videoCodec";
import { ShowNotification } from "../../../utils/utils";
import MediaTile from "./MediaTile";

interface ProductImageGalleryProps {
  // Both optional and only used to restyle the existing global upload
  // progress signal onto whichever tile(s) hold a pending (not-yet-saved)
  // File — no new per-file upload pipeline.
  uploadProgress?: number | null;
  isSaving?: boolean;
}

// Texto largo del tooltip junto a "1 video": formato aceptado y la ruta de
// iPhone para obtenerlo (el rechazo del códec usa un mensaje propio, videoCodec.ts).
const VIDEO_REQUIREMENTS_TOOLTIP =
  "El video debe ser MP4 o MOV en H.264. En iPhone: Ajustes > Cámara > Formatos > «Más compatible».";

const ProductImageGallery: React.FC<ProductImageGalleryProps> = ({
  uploadProgress = null,
  isSaving = false,
}) => {
  const { values, setFieldValue } = useFormikContext<Product>();
  const { media = [] } = values;
  // Última lista conocida: handleFileChange espera el análisis del códec y no
  // debe pisar cambios hechos mientras tanto (borrar, reordenar, otra selección).
  const mediaRef = React.useRef<any[]>(media);
  mediaRef.current = media;
  const [activeMediaId, setActiveMediaId] = React.useState<string | number | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    // Reordenar con teclado: Espacio/Enter levanta, flechas mueven.
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const {
    crop,
    zoom,
    croppingMedia,
    imageUrl,
    setCrop,
    setZoom,
    handleCropComplete,
    handleOpenCropModal,
    handleCloseCropModal,
    handleApplyCrop,
    handleZoomChange,
  } = useImageCropper((croppedImage) => {
    if (activeMediaId !== null) {
      handleCrop(activeMediaId, croppedImage);
    }
  });

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    try {
      const files = input.files;
      if (!files) return;

      const newMedia = Array.from(files);
      // Se limpia ya para poder reintentar con el mismo archivo tras un rechazo.
      input.value = "";
      const activeMedia = media.filter((m) => !m._delete);
      const validationError = validateMedia(newMedia, activeMedia);
      if (validationError) {
        ShowNotification({ message: validationError, type: "error" });
        return;
      }

      for (const file of newMedia) {
        const codecError = await getVideoCodecError(file);
        if (codecError) {
          ShowNotification({ message: codecError, type: "error" });
          return;
        }
      }

      // Revalidar contra la lista actual: pudo cambiar durante el await.
      const currentMedia = mediaRef.current;
      const currentError = validateMedia(
        newMedia,
        currentMedia.filter((m) => !m._delete),
      );
      if (currentError) {
        ShowNotification({ message: currentError, type: "error" });
        return;
      }

      const newItems = newMedia.map((file, index) => ({
        id: Date.now() + index,
        file: file,
        originalFile: file,
        name: file.name,
        media_type: file.type.startsWith("image/") ? "image" : "video",
        product: 0,
        isNew: true,
      }));

      const nextMedia = [...currentMedia, ...newItems];
      // Se actualiza ya, sin esperar el re-render, por si hay otra selección en curso.
      mediaRef.current = nextMedia;
      setFieldValue("media", nextMedia);
    } catch (error) {
      console.error("Error en handleFileChange:", error);
      ShowNotification({
        message: "Error al procesar los archivos",
        type: "error",
      });
    }
  };

  function handleDragEnd(event: DragEndEvent) {
    try {
      const { active, over } = event;
      if (!over) return;
      if (active.id !== over.id) {
        const oldIndex = media.findIndex(
          (item: any) => item.id.toString() === String(active.id),
        );
        const newIndex = media.findIndex(
          (item: any) => item.id.toString() === String(over.id),
        );
        if (oldIndex === -1 || newIndex === -1) return;
        const newItems = arrayMove(media, oldIndex, newIndex);
        setFieldValue(
          "media",
          newItems.map((item: any, index: number) => ({
            ...item,
            order: index,
          })),
        );
      }
    } catch (error) {
      console.error("Error en handleDragEnd:", error);
    }
  }

  const handleDelete = (id: string | number) => {
    const newMedia = media
      .map((item: any) => {
        if (item.id === Number(id)) {
          if (item.isNew) {
            return null; // remove new uploads entirely
          }
          return { ...item, _delete: true }; // mark backend items as deleted
        }
        return item;
      })
      .filter(Boolean);

    setFieldValue("media", newMedia);
  };

  const handleCrop = (id: string | number, file: File) => {
    const newMedia = media.map((item: any) => {
      if (item.id.toString() === id.toString()) {
        return { ...item, file: file, name: file.name };
      }
      return item;
    });
    setFieldValue("media", newMedia);
  };

  const handleOpenCropModalWithId = (id: string | number) => {
    const mediaToCrop = media.find(
      (item: any) => item.id.toString() === id.toString(),
    );
    if (mediaToCrop) {
      setActiveMediaId(id);
      const fileToCrop = mediaToCrop.originalFile || mediaToCrop.file;
      handleOpenCropModal(fileToCrop);
    }
  };

  const activeMedia = media.filter((item: any) => !item._delete);
  const images = activeMedia.filter((item: any) => item.media_type === "image");
  const video = activeMedia.find((item: any) => item.media_type === "video");

  // Per-tile caption while the whole payload is mid-upload (Publish click),
  // shown only on tiles holding a pending (unsaved) File — restyles the
  // existing global uploadProgress signal, no new per-file upload logic.
  const captionFor = (item: any) => {
    if (!isSaving || !item?.isNew) return undefined;
    if (uploadProgress === null) return "Procesando...";
    return `Subiendo...${uploadProgress}%`;
  };

  const imageSlots = [0, 1, 2].map((slotIndex) => images[slotIndex] ?? null);

  return (
    <Box sx={{ border: (theme) => `1px solid ${theme.palette.border.field}`, borderRadius: 2, padding: { xs: 4, md: 5 } }}>
      <ImageCropModal
        open={!!croppingMedia}
        onClose={handleCloseCropModal}
        onApply={handleApplyCrop}
        image={imageUrl}
        crop={crop}
        zoom={zoom}
        onCropChange={setCrop}
        onZoomChange={setZoom}
        onCropComplete={handleCropComplete}
        handleZoomChange={handleZoomChange}
      />
      <input
        type="file"
        multiple
        accept="image/*,video/*"
        data-testid="product-media-input"
        ref={fileInputRef}
        onChange={handleFileChange}
        style={{ display: "none" }}
      />
      <Box display="flex" alignItems="center" gap={2} mb={1}>
        <CollectionsIcon />
        <Typography variant="h6" fontWeight="bold">
          Imágenes y video del producto
        </Typography>
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Agrega hasta 3 imágenes y 1 video
        <Tooltip
          title={VIDEO_REQUIREMENTS_TOOLTIP}
          describeChild
          arrow
          placement="top"
          // Mouse: hover. Teclado: foco (Esc cierra). Móvil: un toque lo abre
          // al instante (sin la pulsación larga de 700 ms de MUI) y se oculta solo.
          enterTouchDelay={0}
          leaveTouchDelay={6000}
        >
          <IconButton
            type="button"
            size="small"
            aria-label="Requisitos del video"
            sx={{ p: 0.5, ml: 0.5, mt: "-2px", verticalAlign: "middle" }}
          >
            <InfoOutlinedIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>{" "}
        para presentar mejor tu producto.
      </Typography>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={images.map((item: any) => item.id.toString())}
          strategy={rectSortingStrategy}
        >
          <Box
            sx={{
              display: { xs: "grid", sm: "flex" },
              gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))" },
              columnGap: { xs: 3, sm: 6 },
              rowGap: { xs: 6, sm: 0 },
              minWidth: 0,
              maxWidth: "100%",
            }}
          >
            {imageSlots.map((item, index) =>
              item ? (
                <MediaTile
                  key={String(item.id)}
                  id={String(item.id)}
                  kind="image"
                  filled
                  sortable
                  isCover={index === 0}
                  file={item.file}
                  caption={captionFor(item)}
                  onDelete={() => handleDelete(String(item.id))}
                  onCrop={() => handleOpenCropModalWithId(String(item.id))}
                />
              ) : (
                <MediaTile
                  key={`empty-image-${index}`}
                  id={`empty-image-${index}`}
                  kind="image"
                  filled={false}
                  onAdd={() => fileInputRef.current?.click()}
                />
              ),
            )}
            {video ? (
              <MediaTile
                key={String(video.id)}
                id={String(video.id)}
                kind="video"
                filled
                file={video.file}
                caption={captionFor(video)}
                onDelete={() => handleDelete(String(video.id))}
              />
            ) : (
              <MediaTile
                key="empty-video"
                id="empty-video"
                kind="video"
                filled={false}
                onAdd={() => fileInputRef.current?.click()}
              />
            )}
          </Box>
        </SortableContext>
      </DndContext>
    </Box>
  );
};

export default ProductImageGallery;
