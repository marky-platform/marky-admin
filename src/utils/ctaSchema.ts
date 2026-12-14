import * as Yup from "yup";

/** Validación de los campos CTA del formulario de producto. */
export const ctaSchemaFields = {
  ctaEnabled: Yup.boolean(),
  ctaType: Yup.string().when("ctaEnabled", {
    is: true,
    then: (schema) =>
      schema
        .oneOf(["whatsapp", "external_link"], "Selecciona el destino del CTA")
        .required("Selecciona el destino del CTA"),
    otherwise: (schema) => schema.notRequired(),
  }),
  ctaLabel: Yup.string().when("ctaEnabled", {
    is: true,
    then: (schema) => schema.required("Selecciona el texto del botón"),
    otherwise: (schema) => schema.notRequired(),
  }),
  ctaDestination: Yup.string().when(["ctaEnabled", "ctaType"], {
    is: (enabled: boolean, type: string) =>
      enabled && type === "external_link",
    then: (schema) =>
      schema
        .matches(
          /^https?:\/\/[^\s]+$/i,
          {
            message:
              "Ingresa una URL válida que comience con http:// o https://",
            // Vacío lo reporta `required`, con su propio mensaje.
            excludeEmptyString: true,
          },
        )
        .required("Ingresa la URL a la que quieres dirigir"),
    otherwise: (schema) =>
      schema.when("ctaEnabled", {
        is: true,
        then: (requiredSchema) =>
          requiredSchema.required("Selecciona un número de WhatsApp"),
        otherwise: (optionalSchema) => optionalSchema.notRequired(),
      }),
  }),
};
