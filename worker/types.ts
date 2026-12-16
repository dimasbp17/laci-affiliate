import type { Me } from "@shared/api-types";
import type { Db } from "./db/client";

export type AppEnv = {
  Bindings: CloudflareBindings;
  Variables: {
    db: Db;
    /** Id baris sesi yang valid; diisi middleware sesi di worker/index.ts. */
    sessionId: number;
    user: Me;
  };
};
