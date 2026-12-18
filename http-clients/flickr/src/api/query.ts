/**
 * Shared schema for extra query parameters forwarded to the Flickr API.
 *
 * @module api/query
 */

import { z } from "zod";

/** Extra query parameters must be scalars that can be sent in a URL. */
export const QueryValueSchema = z.union([z.string(), z.number(), z.boolean()]);
