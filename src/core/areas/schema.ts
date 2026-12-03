import { z } from "zod";
import { optionalText, requiredText } from "@/shared/forms";

// The name is unique per owner without regard to case: the database enforces it.
export const areaSchema = z.object({
  name: requiredText,
  notes: optionalText,
});

export const renameAreaSchema = areaSchema.pick({ name: true });
