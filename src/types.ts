/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LessonIntegrationSettings {
  gradeLevel: "Tiểu học" | "THCS" | "THPT";
  grade: string;
  subject: string;
  lessonName: string;
  integrationLevel: "nhẹ" | "vừa" | "sâu";
  onlineTools: boolean;
  internetRequired: boolean;
  studentCategory: "bình thường" | "hạn chế năng lực số" | "khá giỏi";
  customApiKey: string;
}

export interface FileData {
  name: string;
  size: number;
  type: string;
  contentHtml: string;
  rawText: string;
  arrayBuffer?: ArrayBuffer;
}

export interface PresetSubject {
  name: string;
  grades: string[];
}
