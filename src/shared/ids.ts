import { z } from "zod";

/** Whether a route segment is a well-formed id: anything else is a page that does not exist, not a server error. */
export const isId = (id: string) => z.guid().safeParse(id).success;
