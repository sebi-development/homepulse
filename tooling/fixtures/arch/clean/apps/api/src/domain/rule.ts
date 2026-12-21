import type { Reading } from "./reading.ts";
export const isHot = (reading: Reading): boolean => reading.value > 30;
