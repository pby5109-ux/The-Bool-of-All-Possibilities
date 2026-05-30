/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RevelationData {
  revelation: string;
  sentiment: "sadness" | "anxiety" | "confusion" | "anger" | "peace";
  sentimentChinese: string;
  colorTheme: string;
}

export interface ArchiveEntry {
  id: string;
  revelation: string;
  query: string; // The trouble they shared, if any (otherwise '随机翻页' or '缘起')
  sentiment: string;
  sentimentChinese: string;
  colorTheme: string;
  timestamp: string; // Formatting localized time
}

export interface PresetQuote {
  revelation: string;
  sentimentChinese: string;
  colorTheme: string;
  sentiment: "sadness" | "anxiety" | "confusion" | "anger" | "peace";
}
