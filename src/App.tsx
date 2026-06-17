/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import * as mammoth from "mammoth";
import { 
  FileDown, 
  FileText, 
  Settings, 
  ArrowRight, 
  Sparkles, 
  CheckCircle, 
  AlertCircle, 
  RotateCcw, 
  Trash2, 
  FileUp, 
  RefreshCw, 
  Sliders, 
  ChevronRight, 
  ShieldAlert, 
  BookOpen, 
  ToggleLeft,
  ToggleRight,
  Monitor,
  Wifi,
  Users,
  Edit2,
  Copy,
  Check,
  ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { LessonIntegrationSettings, FileData } from "./types";
import { exportHtmlToDocx } from "./utils/wordExporter";
import { 
  PRESET_SUBJECTS, 
  STUDENT_CATEGORIES, 
  DEMO_ORIGINAL_LESSON_PLAN, 
  DEMO_REFERENCE_LESSON_PLAN, 
  EDUCATIONAL_WARNINGS, 
  STEP_DESCRIPTIONS 
} from "./utils/presets";

export default function App() {
  // Config States
  const [settings, setSettings] = useState<LessonIntegrationSettings>({
    gradeLevel: "THCS",
    grade: "Lớp 6",
    subject: "Tin học",
    lessonName: "Tìm kiếm thông tin trên Internet",
    integrationLevel: "vừa",
    onlineTools: true,
    internetRequired: true,
    studentCategory: "bình thường",
    customApiKey: ""
  });

  // App control states
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [showApiKeyPanel, setShowApiKeyPanel] = useState<boolean>(false);
  const [copiedWarning, setCopiedWarning] = useState<boolean>(false);

  // Files state
  const [originalFile, setOriginalFile] = useState<FileData | null>(null);
  const [referenceFile, setReferenceFile] = useState<FileData | null>(null);
  const [fileParsingError, setFileParsingError] = useState<string | null>(null);

  // Process states
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingStatus, setProcessingStatus] = useState<string>("");
  const [processingProgress, setProcessingProgress] = useState<number>(0);

  // Final Output
  const [integratedHtml, setIntegratedHtml] = useState<string>("");
  const [finalWorkspaceHtml, setFinalWorkspaceHtml] = useState<string>("");

  // DOM Refs
  const originalFileInputRef = useRef<HTMLInputElement>(null);
  const referenceFileInputRef = useRef<HTMLInputElement>(null);
  const editableWorkspaceRef = useRef<HTMLDivElement>(null);

  // Stored Key and Message states
  const [tempApiKey, setTempApiKey] = useState<string>("");
  const [apiKeyMessage, setApiKeyMessage] = useState<{ type: "success" | "neutral" | null; text: string }>({ type: null, text: "" });

  // Load saved API key on mount
  useEffect(() => {
    const savedKey = localStorage.getItem("gemini_custom_api_key");
    if (savedKey) {
      setSettings(prev => ({ ...prev, customApiKey: savedKey }));
      setTempApiKey(savedKey);
    }
  }, []);

  // Sync tempApiKey when panel opens or when settings key updates
  useEffect(() => {
    setTempApiKey(settings.customApiKey || "");
    setApiKeyMessage({ type: null, text: "" });
  }, [settings.customApiKey, showApiKeyPanel]);

  const handleSaveApiKey = () => {
    const cleanKey = tempApiKey.trim();
    if (!cleanKey) {
      setApiKeyMessage({ type: "neutral", text: "Vui lòng nhập khóa API Key hợp lệ trước khi lưu." });
      return;
    }
    setSettings(prev => ({ ...prev, customApiKey: cleanKey }));
    localStorage.setItem("gemini_custom_api_key", cleanKey);
    setApiKeyMessage({ type: "success", text: "Thiết bị của bạn đã lưu trữ bảo mật khóa API Key này thành công!" });
  };

  const handleDeleteApiKey = () => {
    setTempApiKey("");
    setSettings(prev => ({ ...prev, customApiKey: "" }));
    localStorage.removeItem("gemini_custom_api_key");
    setApiKeyMessage({ type: "success", text: "Đã gỡ bỏ khóa API Key cá nhân thành công!" });
  };

  // Auto-fill grades based on subject
  useEffect(() => {
    const selectedSubObj = PRESET_SUBJECTS.find(s => s.name === settings.subject);
    if (selectedSubObj && selectedSubObj.grades.length > 0) {
      if (!selectedSubObj.grades.includes(settings.grade)) {
        setSettings(prev => ({ ...prev, grade: selectedSubObj.grades[0] }));
      }
    }
  }, [settings.subject]);

  // Adjust gradeLevel based on grade selection
  useEffect(() => {
    const gradeNum = parseInt(settings.grade.replace(/\D/g, ""));
    if (gradeNum >= 1 && gradeNum <= 5) {
      setSettings(prev => ({ ...prev, gradeLevel: "Tiểu học" }));
    } else if (gradeNum >= 6 && gradeNum <= 9) {
      setSettings(prev => ({ ...prev, gradeLevel: "THCS" }));
    } else if (gradeNum >= 10 && gradeNum <= 12) {
      setSettings(prev => ({ ...prev, gradeLevel: "THPT" }));
    }
  }, [settings.grade]);

  // Handlers for File Reading
  const handleDocxParse = async (file: File, type: "original" | "reference") => {
    setFileParsingError(null);
    try {
      const reader = new FileReader();
      
      reader.onload = async (event) => {
        const arrayBuffer = event.target?.result as ArrayBuffer;
        if (!arrayBuffer) {
          throw new Error("Không thể đọc mảng nhị phân của tệp.");
        }
        
        let mammothResult;
        try {
          mammothResult = await mammoth.convertToHtml({ arrayBuffer });
        } catch (mammothErr) {
          console.error("Mammoth core parsing error", mammothErr);
          throw new Error("Lỗi đọc cấu trúc Word (.docx). Vui lòng kiểm tra lại tệp.");
        }

        const htmlResult = mammothResult.value;
        const textResult = htmlResult.replace(/<[^>]+>/g, "");

        const parsedFileData: FileData = {
          name: file.name,
          size: file.size,
          type: file.type,
          contentHtml: htmlResult,
          rawText: textResult,
          arrayBuffer
        };

        if (type === "original") {
          setOriginalFile(parsedFileData);
          // Auto fill Lesson Name if original file name matches something
          const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/KHBD_|Giao_an_|GiaoAn_/gi, " ").trim();
          setSettings(prev => ({ ...prev, lessonName: prev.lessonName || cleanName }));
        } else {
          setReferenceFile(parsedFileData);
        }
      };

      reader.readAsArrayBuffer(file);
    } catch (error: any) {
      setFileParsingError(`Lỗi đọc tệp ${file.name}: ${error.message || error}`);
    }
  };

  const onFileSelectChange = (e: React.ChangeEvent<HTMLInputElement>, type: "original" | "reference") => {
    if (e.target.files && e.target.files[0]) {
      handleDocxParse(e.target.files[0], type);
    }
  };

  // Drag and Drop implementation
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, type: "original" | "reference") => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith(".docx")) {
        handleDocxParse(file, type);
      } else {
        setFileParsingError("Lỗi: Hệ thống tối ưu hóa và yêu cầu định dạng tài liệu Word .docx để giữ vững bố cục bản gốc!");
      }
    }
  };

  // Demo loader trigger
  const loadDemoPresets = (type: "both" | "original" | "reference") => {
    setFileParsingError(null);
    if (type === "original" || type === "both") {
      setOriginalFile({
        name: "KHBD_Khoi_dong_goc_Chuan.docx",
        size: 24500,
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        contentHtml: DEMO_ORIGINAL_LESSON_PLAN,
        rawText: DEMO_ORIGINAL_LESSON_PLAN.replace(/<[^>]+>/g, "")
      });
      setSettings(prev => ({ ...prev, lessonName: "Tìm kiếm thông tin trên Internet", subject: "Tin học", grade: "Lớp 6" }));
    }
    if (type === "reference" || type === "both") {
      setReferenceFile({
        name: "Giao_an_Mau_Chuan_QuyetDinh3439.docx",
        size: 32000,
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        contentHtml: DEMO_REFERENCE_LESSON_PLAN,
        rawText: DEMO_REFERENCE_LESSON_PLAN.replace(/<[^>]+>/g, "")
      });
    }
  };

  // API submit trigger - Integration pipeline
  const handleIntegrateAI = async () => {
    if (!originalFile) {
      setFileParsingError("Vui lòng tải lên hoặc chọn Kế hoạch dạy học gốc cần tích hợp.");
      return;
    }

    setIsProcessing(true);
    setProcessingProgress(15);
    setProcessingStatus("Đang đọc và phân tích cấu trúc cấu trúc kế hoạch dạy học gốc...");

    // Smooth simulated workflow steps for high pedagogical trust
    const stages = [
      { progress: 35, status: "Đang phân tích chương trình Quyết định 3439/QĐ-BGDĐT phù hợp với cấp học..." },
      { progress: 55, status: "Đang đối chiếu cách hành văn của giáo viên tại giáo án mẫu..." },
      { progress: 75, status: "Đang thiết lập các điểm neo hoạt động sư phạm (Khởi động, Hình thành kiến thức, Luyện tập, Vận dụng)..." },
      { progress: 90, status: "Đang tiến hành đắp linh hoạt năng lực số và giải pháp tích hợp AI..." }
    ];

    let currentStageIndex = 0;
    const interval = setInterval(() => {
      if (currentStageIndex < stages.length) {
        setProcessingProgress(stages[currentStageIndex].progress);
        setProcessingStatus(stages[currentStageIndex].status);
        currentStageIndex++;
      } else {
        clearInterval(interval);
      }
    }, 1200);

    try {
      const response = await fetch("/api/integrate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          originalContentHtml: originalFile.contentHtml,
          referenceContentHtml: referenceFile?.contentHtml || "",
          settings: {
            gradeLevel: settings.gradeLevel,
            grade: settings.grade,
            subject: settings.subject,
            lessonName: settings.lessonName,
            integrationLevel: settings.integrationLevel,
            onlineTools: settings.onlineTools,
            internetRequired: settings.internetRequired,
            studentCategory: settings.studentCategory
          },
          customApiKey: settings.customApiKey
        })
      });

      const contentType = response.headers.get("content-type") || "";
      const status = response.status;
      const ok = response.ok;

      // Đọc phản hồi dưới dạng văn bản thô để kiểm soát định dạng trước khi parse JSON
      const rawText = await response.text();

      // Bổ sung log/debug trong console để biết response status, content-type và 300 ký tự đầu tiên của response body
      console.log(`[API Response Debug] Status: ${status}`);
      console.log(`[API Response Debug] Content-Type: ${contentType}`);
      console.log(`[API Response Debug] Body (first 300 chars):`, rawText.substring(0, 300));

      clearInterval(interval);

      if (!contentType.includes("application/json")) {
        throw new Error("API trả về HTML/không phải JSON. Vui lòng kiểm tra endpoint backend hoặc cấu hình deploy.");
      }

      let data: any;
      try {
        data = JSON.parse(rawText);
      } catch (parseError: any) {
        throw new Error(`Đầu ra lỗi phân tích cú pháp JSON: ${parseError.message}`);
      }

      if (!ok || !data.success) {
        throw new Error(data.error || "Gặp lỗi phản hồi từ máy chủ xử lý AI.");
      }

      setProcessingProgress(100);
      setIntegratedHtml(data.integratedHtml);
      setFinalWorkspaceHtml(data.integratedHtml);
      
      // Delay transition for visual satisfaction
      setTimeout(() => {
        setIsProcessing(false);
        setCurrentStep(4); // Advance directly to Preview/Edits Panel!
      }, 600);

    } catch (err: any) {
      clearInterval(interval);
      setIsProcessing(false);
      setFileParsingError(`Quá trình xử lý thất bại: ${err.message || err}. Vui lòng kiểm tra lại Key API hoặc liên hệ hỗ trợ.`);
    }
  };

  // Monitor workspace edits in contentEditable
  const handleWorkspaceBlur = () => {
    if (editableWorkspaceRef.current) {
      setFinalWorkspaceHtml(editableWorkspaceRef.current.innerHTML);
    }
  };

  // Export to docx
  const handleExportWord = async () => {
    const filename = `KHBD_Tich_hop_AI_${settings.lessonName.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0,10)}.docx`;
    
    // Ensure we fetch state immediately from editable container to reflect last changes
    const markup = editableWorkspaceRef.current ? editableWorkspaceRef.current.innerHTML : finalWorkspaceHtml;
    
    setIsProcessing(true);
    setProcessingStatus("Đang soạn cấu trúc văn bản Microsoft Word và tô đỏ nội dung AI...");
    setProcessingProgress(50);

    try {
      await exportHtmlToDocx(markup, filename);
      setProcessingProgress(100);
      setTimeout(() => {
        setIsProcessing(false);
      }, 500);
    } catch (e: any) {
      setIsProcessing(false);
      setFileParsingError(`Không thể đóng gói tệp .docx: ${e.message || e}`);
    }
  };

  const copyNotification = () => {
    setCopiedWarning(true);
    setTimeout(() => setCopiedWarning(false), 2000);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-900 text-slate-100 font-sans overflow-hidden selection:bg-blue-500/30 selection:text-blue-200">
      {/* Header Section */}
      <header className="h-16 bg-slate-950 text-white flex items-center justify-between px-6 shrink-0 shadow-md border-b border-slate-900 select-none">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-blue-600 rounded-lg text-white font-bold select-none shrink-0 border border-blue-500">
            <Sparkles className="w-5 h-5 animate-pulse text-white" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold leading-tight uppercase tracking-wide flex items-center gap-2">
              Kế hoạch bài dạy có tích hợp AI
              <span className="hidden lg:inline text-[9px] font-bold px-2 py-0.5 bg-blue-800 text-blue-100 rounded-full border border-blue-650 shrink-0">
                Quyết định 3439/BGD
              </span>
            </h1>
            <p className="text-[10px] text-blue-300 opacity-90 uppercase font-semibold tracking-wider">Hỗ trợ soạn tích hợp năng lực trí tuệ nhân tạo vào bài học giáo khoa</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowApiKeyPanel(!showApiKeyPanel)}
            className={`px-3 py-1.5 text-xs font-bold border rounded-lg transition-all cursor-pointer ${
              showApiKeyPanel 
                ? "bg-blue-600 text-white border-blue-500" 
                : settings.customApiKey
                  ? "bg-emerald-950/40 text-emerald-400 border-emerald-800/60"
                  : "border-slate-800 hover:bg-slate-800 text-slate-300"
            }`}
          >
            {settings.customApiKey ? "Đang dùng API Key riêng" : "⚙️ Cấu hình API Key"}
          </button>

          {originalFile && (
            <button
              onClick={() => {
                if (confirm("Xóa toàn bộ tiến trình để thực hiện lại từ đầu?")) {
                  setOriginalFile(null);
                  setReferenceFile(null);
                  setIntegratedHtml("");
                  setFinalWorkspaceHtml("");
                  setCurrentStep(1);
                }
              }}
              className="p-1.5 text-blue-300 hover:text-rose-400 hover:bg-blue-900/50 rounded-lg transition-colors cursor-pointer"
              title="Khởi tạo mới"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <div className="hidden sm:flex items-center gap-2 border-l border-blue-800/80 pl-4">
            <div className="w-8 h-8 rounded-full bg-blue-800 flex items-center justify-center font-bold text-sm text-blue-200 font-sans">
              GV
            </div>
            <div className="flex flex-col text-left">
              <span className="text-xs font-bold leading-tight text-white">Nguyễn Văn A</span>
              <span className="text-[9px] text-blue-300">Giáo viên Tin học</span>
            </div>
          </div>
        </div>
      </header>

      {/* Slide API Panel */}
      <AnimatePresence>
        {showApiKeyPanel && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-slate-950 border-b border-slate-800 overflow-hidden shrink-0"
          >
            <div className="max-w-4xl mx-auto px-6 py-4 text-sm">
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-xs space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex space-x-2">
                    <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-100 text-sm">Cài đặt Google Gemini API Key cá nhân</h4>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        Theo mặc định hệ thống chạy thông qua máy chủ bảo mật trung gian hỗ trợ giáo trình. Nếu muốn nâng cao độ ổn định, tốc độ xử lý nhanh và bảo mật riêng biệt, giáo viên có thể dán khóa API Key cá nhân vào đây.
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                        <span className="text-slate-350">👉 Bạn chưa có khóa API?</span>
                        <a 
                          href="https://aistudio.google.com/app/apikey" 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-blue-400 hover:text-blue-300 hover:underline font-bold inline-flex items-center gap-1 bg-blue-950/40 px-2 py-0.5 rounded border border-blue-900/40 transition-colors"
                        >
                          Lấy API Key hoàn toàn miễn phí tại Google AI Studio
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowApiKeyPanel(false)}
                    className="text-slate-400 hover:text-white text-xs font-bold px-2 py-1 hover:bg-slate-800 rounded transition-colors"
                  >
                    Đóng [X]
                  </button>
                </div>
                
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      placeholder="Nhập API Key Gemini riêng của bạn tại đây (ví dụ: AIzaSy...)"
                      value={tempApiKey}
                      onChange={(e) => setTempApiKey(e.target.value)}
                      className="flex-1 text-white bg-slate-950 border border-slate-800 text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 font-mono"
                    />
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={handleSaveApiKey}
                        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95 flex items-center gap-1"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Lưu API Key
                      </button>
                      {settings.customApiKey && (
                        <button
                          onClick={handleDeleteApiKey}
                          className="px-4 py-2.5 bg-rose-605 hover:bg-rose-705 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95 flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Xóa khóa hiện tại
                        </button>
                      )}
                    </div>
                  </div>

                  {apiKeyMessage.text && (
                    <div className={`text-[11px] font-semibold py-2 px-3 rounded-lg flex items-center gap-1.5 ${
                      apiKeyMessage.type === "success" 
                        ? "bg-emerald-950/40 text-emerald-450 border border-emerald-900/30 animate-pulse" 
                        : "bg-slate-950 text-slate-350 border border-slate-800"
                    }`}>
                      {apiKeyMessage.type === "success" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      <span>{apiKeyMessage.text}</span>
                    </div>
                  )}

                  {settings.customApiKey && !apiKeyMessage.text && (
                    <div className="text-emerald-400 text-[11px] font-medium flex items-center bg-emerald-955/10 border border-emerald-900/25 p-2 rounded-lg">
                      <CheckCircle className="w-3.5 h-3.5 mr-1.5 text-emerald-400 shrink-0" /> 
                      Hệ thống đang áp dụng API Key cá nhân của bạn: <span className="font-mono ml-1 bg-emerald-950 text-emerald-300 font-bold px-1.5 py-0.5 rounded text-[10px]">{`AIzaSy...${settings.customApiKey.substring(Math.max(0, settings.customApiKey.length - 6))}`}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar Navigation */}
        <aside className="w-64 bg-slate-950 border-r border-slate-800 p-4 flex flex-col shrink-0 hidden md:flex h-full select-none justify-between">
          <div className="space-y-4">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Quy trình tích hợp số</div>
            
            <nav className="space-y-1">
              {STEP_DESCRIPTIONS.map((stepItem) => {
                const isStepFinished = currentStep > stepItem.step;
                const isStepActive = currentStep === stepItem.step;
                
                return (
                  <button
                    key={stepItem.step}
                    onClick={() => {
                      if (stepItem.step === 1 || stepItem.step === 2) {
                        setCurrentStep(1);
                      } else if (stepItem.step === 4 && integratedHtml) {
                        setCurrentStep(4);
                      }
                    }}
                    disabled={!integratedHtml && stepItem.step > 2}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-lg text-left transition-all text-xs font-semibold ${
                      isStepActive
                        ? "bg-blue-950/60 text-blue-300 font-bold border-l-4 border-blue-500 shadow-xs"
                        : isStepFinished 
                          ? "text-blue-400 hover:bg-slate-900"
                          : "text-slate-500 hover:bg-slate-900/50 opacity-60 cursor-not-allowed"
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 font-bold transition-colors ${
                      isStepActive
                        ? "bg-blue-600 text-white shadow-xs"
                        : isStepFinished
                          ? "bg-blue-950 text-blue-300"
                          : "bg-slate-800 text-slate-500"
                    }`}>
                      {isStepFinished ? <Check className="w-3.5 h-3.5" /> : stepItem.step}
                    </span>
                    <div className="flex flex-col text-left">
                      <span className="leading-tight text-slate-100 font-bold">{stepItem.title}</span>
                      <span className="text-[9px] text-slate-400 font-normal mt-0.5 line-clamp-1">{stepItem.desc}</span>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Warning disclaimer at sidebar bottom */}
          <div className="p-3 bg-amber-950/20 rounded-lg border border-amber-900/40 mb-2 text-left">
            <div className="flex gap-2 text-amber-300 items-center mb-1">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-500" />
              <span className="text-[10px] font-bold uppercase tracking-wide">Cảnh báo Bảo mật</span>
            </div>
            <p className="text-[10px] text-amber-400 mt-1 leading-relaxed italic">
              Không đưa thông tin cá nhân của học sinh lên trợ lý AI. Giáo viên có trách nhiệm kiểm tra kỹ kết quả trước khi giảng dạy thực tế.
            </p>
          </div>
        </aside>

        {/* Workspace Area */}
        <section className="flex-1 flex flex-col overflow-hidden bg-slate-900 text-slate-200">
          
          {/* Config bar */}
          <div className="h-14 bg-slate-950 border-b border-slate-900 px-6 flex items-center justify-between shadow-xs shrink-0 select-none">
            <div className="flex gap-6 items-center">
              <div className="flex flex-col text-left">
                <label className="text-[9px] uppercase font-bold text-slate-550">Môn học &amp; Lớp</label>
                <span className="text-xs font-bold text-slate-300 block">
                  {settings.subject} [ {settings.grade} - {settings.gradeLevel} ]
                </span>
              </div>
              <div className="h-6 w-px bg-slate-800"></div>
              <div className="flex flex-col text-left">
                <label className="text-[9px] uppercase font-bold text-slate-550">Mức độ AI</label>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase inline-block text-center ${
                  settings.integrationLevel === "nhẹ" 
                    ? "bg-slate-800 text-slate-350 border border-slate-705/30" 
                    : settings.integrationLevel === "vừa" 
                      ? "bg-blue-950 text-blue-400 border border-blue-900/40" 
                      : "bg-rose-950 text-rose-450 border border-rose-900/40"
                }`}>
                  {settings.integrationLevel === "nhẹ" ? "Vừa phải" : settings.integrationLevel === "vừa" ? "Tiêu Chuẩn" : "Chuyên Sâu"}
                </span>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setCurrentStep(1)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 rounded text-xs font-bold border border-slate-700 active:scale-95 transition-all"
              >
                Chỉnh sửa cấu hình
              </button>
              {originalFile && currentStep < 4 ? (
                <button 
                  onClick={handleIntegrateAI}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold shadow-sm active:scale-95 transition-all flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Soạn tích hợp AI</span>
                </button>
              ) : null}
              {finalWorkspaceHtml ? (
                <button 
                  onClick={handleExportWord}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold shadow-sm active:scale-95 transition-all flex items-center gap-1"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Xuất .docx</span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Dynamic Content Frame with inner scroll */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
            
            {/* Dynamic Alerts inside workspace */}
            {fileParsingError && (
              <div className="bg-rose-950/20 border border-rose-900/40 rounded-xl p-4 flex items-start space-x-3 shadow-xs text-left">
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-rose-300 uppercase tracking-wide">Phát hiện sự cố tệp tin / hệ thống</h4>
                  <p className="text-xs text-rose-400 mt-1 leading-relaxed">{fileParsingError}</p>
                </div>
                <button 
                  onClick={() => setFileParsingError(null)}
                  className="text-xs font-bold text-rose-450 hover:text-rose-300"
                >
                  X
                </button>
              </div>
            )}

            {/* Mobile step bar indicator */}
            <div className="block md:hidden bg-slate-950 p-4 rounded-xl border border-slate-850 text-left">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 mb-2">
                <span>TIẾN TRÌNH THỰC HIỆN:</span>
                <span className="text-blue-400">Bước {currentStep}/5</span>
              </div>
              <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full rounded-full transition-all duration-300" style={{ width: `${(currentStep / 5) * 100}%` }} />
              </div>
              <p className="text-[11px] text-slate-400 mt-2 font-medium">
                {STEP_DESCRIPTIONS[currentStep - 1]?.title}: {STEP_DESCRIPTIONS[currentStep - 1]?.desc}
              </p>
            </div>

            {/* Global Warning container - highly prominent layout */}
            <div className="bg-amber-955/15 border border-amber-900/30 rounded-2xl p-4 sm:p-5 text-left">
              <div className="flex items-start space-x-3 mb-3">
                <ShieldAlert className="w-5 h-5 text-amber-500 mt-0.5 animate-bounce" style={{ animationDuration: '3s' }} />
                <h3 className="text-sm font-bold text-amber-200">Hướng dẫn an toàn Giáo dục & Trách nhiệm AI (QĐ 3439/QĐ-BGDĐT)</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {EDUCATIONAL_WARNINGS.map((warning, i) => (
                  <div key={i} className="text-xs text-amber-300/90 leading-relaxed pl-2 border-l border-amber-900/35 py-0.5">
                    {warning}
                  </div>
                ))}
              </div>
            </div>

            {/* Standard Steps Panels wrapper */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* STEP 1: CONFIGURE & SETTINGS */}
              <div className={`lg:col-span-4 space-y-6 ${currentStep === 4 ? "hidden" : "block"}`}>
                <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-sm p-5 space-y-5 text-left">
                  <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
                    <Sliders className="w-5 h-5 text-blue-400" />
                    <h3 className="font-bold text-slate-100">1. Đề mục & Mức độ tích hợp</h3>
                  </div>

              {/* Subject */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400">Chọn môn học</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {PRESET_SUBJECTS.map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() => setSettings(prev => ({ ...prev, subject: preset.name }))}
                      className={`text-xs px-3 py-2 rounded-lg font-medium border text-left transition-all ${
                        settings.subject === preset.name
                          ? "bg-blue-950 border-blue-500 text-blue-300 font-bold shadow-xs"
                          : "bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850"
                      }`}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

               {/* Grade */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400">Lớp học tương ứng</label>
                <select
                  value={settings.grade}
                  onChange={(e) => setSettings(prev => ({ ...prev, grade: e.target.value }))}
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 text-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {(PRESET_SUBJECTS.find(s => s.name === settings.subject)?.grades || ["Lớp 6"]).map((g) => (
                    <option key={g} value={g} className="bg-slate-950 text-slate-250">{g}</option>
                  ))}
                </select>
              </div>

              {/* Lesson name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400">Tên bài giảng / Kế hoạch bài dạy</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Định dạng văn bản, Thuật toán..."
                  value={settings.lessonName}
                  onChange={(e) => setSettings(prev => ({ ...prev, lessonName: e.target.value }))}
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-650 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>

              <div className="border-t border-slate-800 pt-3 space-y-4">
                <div className="flex items-center space-x-2 pb-1">
                  <Sparkles className="w-4 h-4 text-blue-400" />
                  <h4 className="text-xs font-bold text-slate-200">Chiều sâu và công nghệ tích hợp</h4>
                </div>

                {/* Level of integration */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-450">Mức độ can thiệp của AI</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(["nhẹ", "vừa", "sâu"] as const).map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => setSettings(prev => ({ ...prev, integrationLevel: lvl }))}
                        className={`text-[11px] py-1.5 rounded-md font-semibold border capitalize transition-all ${
                          settings.integrationLevel === lvl
                            ? "bg-blue-950 border-blue-500 text-blue-350 font-bold"
                            : "bg-slate-900 border-slate-800 text-slate-450 hover:bg-slate-850"
                        }`}
                      >
                        {lvl === "nhẹ" ? "Nhẹ" : lvl === "vừa" ? "Vừa" : "Chuyên Sâu"}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-450 italic mt-1 leading-relaxed">
                    {settings.integrationLevel === "nhẹ" && "Chỉ đệm 1-2 từ ngữ định hướng AI cơ bản vào Mục tiêu."}
                    {settings.integrationLevel === "vừa" && "Bổ sung đều đặn vào Mục tiêu và 1 Hoạt động thực hành."}
                    {settings.integrationLevel === "sâu" && "Tạo hẳn kịch bản thảo luận nhóm, so sánh chatbot và hoạt động phản biện."}
                  </p>
                </div>

                {/* Switchers */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-300 flex items-center">
                      <Monitor className="w-3.5 h-3.5 mr-1 text-slate-500" /> Đóng vai trò chatbot trực tuyến
                    </span>
                    <button
                      onClick={() => setSettings(prev => ({ ...prev, onlineTools: !prev.onlineTools }))}
                      className="text-slate-400 cursor-pointer"
                    >
                      {settings.onlineTools ? (
                        <ToggleRight className="w-8 h-8 text-blue-500" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-slate-755" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-300 flex items-center">
                      <Wifi className="w-3.5 h-3.5 mr-1 text-slate-500" /> Yêu cầu kết nối Internet
                    </span>
                    <button
                      onClick={() => setSettings(prev => ({ ...prev, internetRequired: !prev.internetRequired }))}
                      className="text-slate-400 cursor-pointer"
                    >
                      {settings.internetRequired ? (
                        <ToggleRight className="w-8 h-8 text-blue-500" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-slate-755" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Target students category */}
                <div className="space-y-1.5 pt-1">
                  <label className="block text-[11px] font-semibold text-slate-450">Đối tượng đặc trưng học sinh</label>
                  <select
                    value={settings.studentCategory}
                    onChange={(e) => setSettings(prev => ({ ...prev, studentCategory: e.target.value as any }))}
                    className="w-full text-xs px-2.5 py-1.5 bg-slate-900 border border-slate-800 text-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-600"
                  >
                    {STUDENT_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value} className="bg-slate-950 text-slate-250">{cat.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* STEP 2: FILES UPLOAD & VERIFICATION */}
          <div className={`space-y-6 ${currentStep === 4 ? "lg:col-span-12" : "lg:col-span-8"}`}>
            
            {/* Step panels wrapper */}
            {currentStep < 4 ? (
              <div className="space-y-6">
                
                {/* Upload zone header */}
                <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-sm p-6 space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center space-x-2">
                      <BookOpen className="w-5 h-5 text-blue-400" />
                      <h3 className="font-bold text-slate-100">2. Nộp tài liệu giáo án (Word .docx)</h3>
                    </div>
                    
                    <button
                      onClick={() => loadDemoPresets("both")}
                      className="text-xs px-3 py-1.5 bg-blue-600 text-white hover:bg-blue-700 font-bold rounded-lg transition-all flex items-center shadow-xs cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 mr-1" />
                      Nhập mẫu giáo án có sẵn (Demo)
                    </button>
                  </div>

                  {/* Dual upload panel */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* File 1: Reference template (Optional but highly recommended) */}
                    <div className="space-y-3">
                      <div>
                        <span className="text-xs font-bold text-slate-300 block">Tệp 1: Giáo án mẫu đã tích hợp AI (Tham chiếu)</span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">Không bắt buộc -- Giúp hệ thống học đối chiếu văn phong mẫu của bạn.</span>
                      </div>

                      <div
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, "reference")}
                        onClick={() => referenceFileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] ${
                          referenceFile 
                            ? "bg-blue-950/20 border-blue-500" 
                            : "bg-slate-900 border-slate-800 hover:border-blue-500 hover:bg-slate-850"
                        }`}
                      >
                        <input
                          type="file"
                          ref={referenceFileInputRef}
                          onChange={(e) => onFileSelectChange(e, "reference")}
                          accept=".docx"
                          className="hidden"
                        />
                        {referenceFile ? (
                          <>
                            <div className="p-2.5 bg-blue-950/65 border border-blue-900 rounded-full text-blue-400 mb-2">
                              <FileText className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-semibold text-slate-200 truncate max-w-full px-2">{referenceFile.name}</span>
                            <span className="text-[10px] text-slate-500 mt-1">Size: {(referenceFile.size / 1024).toFixed(1)} KB</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setReferenceFile(null);
                              }}
                              className="text-[10px] text-rose-455 hover:underline font-bold mt-2 flex items-center cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3 mr-1" /> Gỡ bỏ tệp
                            </button>
                          </>
                        ) : (
                          <>
                            <FileUp className="w-8 h-8 text-slate-550 mb-2" />
                            <span className="text-xs font-medium text-slate-400 block">Kéo thả tệp hoặc nhấp để mở</span>
                            <span className="text-[10px] text-slate-500 block mt-1">Định dạng khuyên dùng: .docx</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* File 2: Original Target (Mandatory) */}
                    <div className="space-y-3">
                      <div>
                        <span className="text-xs font-bold text-slate-300 block">Tệp 2: Giáo án gốc chưa tích hợp (Cần xử lý) <span className="text-rose-500">*</span></span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">Bắt buộc -- Kế hoạch bài dạy gốc cần đắp năng lực AI bổ sung.</span>
                      </div>

                      <div
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, "original")}
                        onClick={() => originalFileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] ${
                          originalFile 
                            ? "bg-blue-950/20 border-blue-500" 
                            : "bg-slate-900 border-slate-800 hover:border-blue-500 hover:bg-slate-850"
                        }`}
                      >
                        <input
                          type="file"
                          ref={originalFileInputRef}
                          onChange={(e) => onFileSelectChange(e, "original")}
                          accept=".docx"
                          className="hidden"
                        />
                        {originalFile ? (
                          <>
                            <div className="p-2.5 bg-blue-950/65 border border-blue-900 rounded-full text-blue-400 mb-2">
                              <FileText className="w-6 h-6" />
                            </div>
                            <span className="text-xs font-semibold text-slate-200 truncate max-w-full px-2">{originalFile.name}</span>
                            <span className="text-[10px] text-slate-500 mt-1">Size: {(originalFile.size / 1024).toFixed(1)} KB</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOriginalFile(null);
                              }}
                              className="text-[10px] text-rose-455 hover:underline font-bold mt-2 flex items-center cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3 mr-1" /> Gỡ bỏ tệp
                            </button>
                          </>
                        ) : (
                          <>
                            <FileUp className="w-8 h-8 text-slate-550 mb-2" />
                            <span className="text-xs font-medium text-slate-400 block">Kéo thả tệp hoặc nhấp để mở</span>
                            <span className="text-[10px] text-slate-500 block mt-1">Đội ngũ hỗ trợ Word .docx</span>
                          </>
                        )}
                      </div>
                    </div>

                  </div>

                  {/* Summary / Start integration buttons */}
                  {originalFile && (
                    <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-left">
                      <div className="text-xs text-slate-400">
                        <span className="font-semibold text-slate-200 flex items-center">
                          <CheckCircle className="w-3.5 h-3.5 text-blue-400 mr-1" /> Sẵn sàng xử lý Kế hoạch bài dạy
                        </span>
                        <span>Môn: {settings.subject} - Lớp: {settings.grade}</span>
                      </div>

                      <button
                        onClick={handleIntegrateAI}
                        disabled={isProcessing}
                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center space-x-2 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-white" />
                        <span>Bắt đầu tích hợp AI</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Previews of loaded plain HTML values for inspection */}
                  {(originalFile || referenceFile) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-4 border-t border-slate-800">
                      {originalFile && (
                        <div className="bg-slate-900/60 p-3.5 rounded-lg border border-slate-800">
                          <span className="text-xs font-bold text-slate-350 block mb-2">Xem tài liệu gốc:</span>
                          <div className="max-h-[180px] overflow-y-auto text-xs prose prose-invert p-2 bg-slate-950 text-slate-300 rounded border border-slate-800/80" dangerouslySetInnerHTML={{ __html: originalFile.contentHtml }} />
                        </div>
                      )}
                      {referenceFile && (
                        <div className="bg-slate-900/60 p-3.5 rounded-lg border border-slate-800">
                          <span className="text-xs font-bold text-slate-350 block mb-2">Xem tài liệu tham chiếu:</span>
                          <div className="max-h-[180px] overflow-y-auto text-xs prose prose-invert p-2 bg-slate-950 text-slate-300 rounded border border-slate-800/80" dangerouslySetInnerHTML={{ __html: referenceFile.contentHtml }} />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Pedagogy explanation based on standards */}
                <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-sm p-6 space-y-4 text-left">
                  <h4 className="font-bold text-slate-200 text-sm">Hiểu về Khung Nội Dung Tích Hợp (Quyết định số 3439/QĐ-BGDĐT)</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-sans">
                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800/60">
                      <span className="font-bold text-blue-400 block mb-1">1. Nhận biết và định hướng</span>
                      <p className="text-slate-400 mt-1 leading-relaxed">Nhận ra AI xung quanh, hiểu giới hạn của máy tính và cách AI hỗ trợ cuộc sống an toàn văn minh.</p>
                    </div>
                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800/60">
                      <span className="font-bold text-blue-400 block mb-1">2. Kỹ năng thực hành</span>
                      <p className="text-slate-400 mt-1 leading-relaxed">Học cách ra câu lệnh (prompt), tìm kiếm, so sánh thông tin, tóm tắt bài và áp dụng thiết kế thông tin sơ đồ.</p>
                    </div>
                    <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-800/60">
                      <span className="font-bold text-blue-400 block mb-1">3. Đạo đức & Trách nhiệm</span>
                      <p className="text-slate-400 mt-1 leading-relaxed">Không đạo văn AI, tôn trọng bản quyền, tự bảo vệ thông tin thông tin tài khoản cá nhân.</p>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              
              /* STEP 4: DOUBLE COLUMN WORKSPACE (COMPUTE COMPLETE PREVIEW & EDIT) */
              <div className="space-y-6">

                {/* Visualizer header metrics info bar */}
                <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-xs p-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                  <div>
                    <h3 className="font-bold text-slate-100 flex items-center">
                      <Edit2 className="w-4 h-4 text-blue-400 mr-1.5" />
                      Không Gian Biên Tập Giáo Án Tích Hợp AI
                    </h3>
                    <p className="text-xs text-slate-450 mt-0.5">
                      Cột trái: Bản giáo án gốc ban đầu. Cột phải: Bản tích hợp mới (Bạn có thể click trực tiếp và tự do chỉnh sửa văn bản này).
                    </p>
                  </div>

                  <div className="flex items-center space-x-3 w-full sm:w-auto shrink-0">
                    <button
                      onClick={() => setCurrentStep(1)}
                      className="px-4 py-2 bg-slate-905 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold rounded-lg transition-all cursor-pointer"
                    >
                      Quay lại cấu hình
                    </button>
                    
                    <button
                      onClick={handleExportWord}
                      className="px-5 py-2.5 bg-rose-605 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center space-x-1.5 cursor-pointer"
                    >
                      <FileDown className="w-4 h-4 text-white" />
                      <span>Xuất Word (.docx đỏ)</span>
                    </button>
                  </div>
                </div>

                {/* Instruction reminder tip */}
                <div className="bg-red-950/20 border border-red-900/60 rounded-xl px-4 py-2.5 text-xs text-red-305 flex items-center space-x-2 text-left">
                  <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping shrink-0" />
                  <p>
                    <strong>Lưu ý quan trọng:</strong> Toàn bộ câu từ do AI sinh ra bổ sung được hiển thị 
                    bằng <span className="font-bold text-red-400 underline">màu đỏ rực rỡ</span>. Trên file Word tải xuống, những phần này sẽ được tô đậm đỏ để quý giáo trình duyệt dễ bắt gặp và khảo sát!
                  </p>
                </div>

                {/* DUAL WORKSPACE CANVASES */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* Left Column: Read-Only Original */}
                  <div className="bg-slate-950 rounded-2xl border border-slate-850 shadow-sm p-6 overflow-hidden flex flex-col h-[650px] text-left">
                    <div className="flex items-center justify-between border-b border-slate-850 pb-3 mb-4 shrink-0">
                      <span className="text-xs font-bold text-slate-350 flex items-center">
                        <FileText className="w-4 h-4 text-slate-500 mr-2" /> Kế hoạch dạy học gốc
                      </span>
                      <span className="text-[10px] bg-slate-905 border border-slate-850 text-slate-400 px-2 py-0.5 rounded font-mono">Đọc dữ liệu</span>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 bg-slate-900/40 p-4 rounded-xl border border-slate-900/80" style={{ fontFamily: "Times New Roman", fontSize: "15px" }}>
                      {originalFile ? (
                        <div 
                          className="prose prose-invert max-w-none text-slate-200 leading-relaxed space-y-4"
                          dangerouslySetInnerHTML={{ __html: originalFile.contentHtml }}
                        />
                      ) : (
                        <p className="text-slate-500 italic text-center py-10">Chưa có dữ liệu bài dạy gốc.</p>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Editable integrated workspace */}
                  <div className="bg-slate-950 rounded-2xl border-2 border-blue-500/80 shadow-md p-6 overflow-hidden flex flex-col h-[650px] relative text-left">
                    <div className="flex items-center justify-between border-b border-slate-850 pb-3 mb-4 shrink-0">
                      <span className="text-xs font-bold text-blue-300 flex items-center">
                        <Sparkles className="w-4 h-4 text-blue-400 mr-2" /> Kế hoạch tích hợp AI (Sẵn sàng soạn thảo)
                      </span>
                      <span className="text-[10px] bg-blue-950 border border-blue-900 text-blue-355 px-2 py-0.5 rounded font-bold">Biên tập viên trực tuyến</span>
                    </div>

                    {/* Rich text Editor container (ContentEditable mapped directly) */}
                    <div 
                      ref={editableWorkspaceRef}
                      contentEditable
                      onBlur={handleWorkspaceBlur}
                      suppressContentEditableWarning
                      className="flex-1 overflow-y-auto pr-2 focus:outline-none text-slate-200 leading-relaxed space-y-4 workspace-editor bg-slate-900 p-4 rounded-xl border border-slate-850"
                      style={{ 
                        fontFamily: "Times New Roman", 
                        fontSize: "15px",
                        lineHeight: "1.6"
                      }}
                      dangerouslySetInnerHTML={{ __html: finalWorkspaceHtml }}
                    />

                    {/* Floating helper note */}
                    <div className="absolute bottom-3 right-3 bg-slate-950 border border-slate-800 text-slate-350 text-[10px] px-3 py-1.5 rounded-lg shadow-md pointer-events-none backdrop-blur-xs flex items-center space-x-1.5 opacity-80 sm:opacity-100">
                      <Edit2 className="w-3 h-3 text-blue-400" />
                      <span>Bạn có thể gõ chữ trực tiếp lên cột này để chủ động tinh chỉnh trước khi tải</span>
                    </div>
                  </div>

                </div>

                {/* Additional controls debajo dual work */}
                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => {
                      if (confirm("Hủy bỏ dữ liệu đã sửa và đồng bộ lại từ bản AI gốc?")) {
                        setFinalWorkspaceHtml(integratedHtml);
                        if (editableWorkspaceRef.current) {
                          editableWorkspaceRef.current.innerHTML = integratedHtml;
                        }
                      }
                    }}
                    className="text-xs text-rose-450 hover:text-rose-350 font-semibold flex items-center cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1" /> Khôi phục dự thảo AI gốc
                  </button>

                  <div className="text-[11px] text-slate-450 italic">
                    Tên tệp sẽ lưu: KHBD_Tich_hop_AI_{settings.lessonName.replace(/\s+/g, "_")}.docx
                  </div>
                </div>

              </div>
            )}

          </div> {/* Closes Step 2 Card column wrapper */}
        </div> {/* Closes Grid Row section */}
      </div> {/* Closes Scrollable Space Wrapper */}

    </section> {/* Closes section */}
  </div> {/* Closes flex level structure */}

      {/* Circle Floating quick download action */}
      {finalWorkspaceHtml && (
        <div className="absolute bottom-16 right-8 flex flex-col gap-2 z-30">
          <button 
            onClick={handleExportWord}
            title="Tải ngay tệp Word .docx"
            className="w-12 h-12 rounded-full bg-blue-600 text-white shadow-xl flex items-center justify-center hover:scale-110 active:scale-90 transition-all cursor-pointer group"
          >
            <FileDown className="w-6 h-6 text-white group-hover:translate-y-0.5 transition-transform" />
          </button>
        </div>
      )}

      {/* Processing Loader Backdrop */}
      <AnimatePresence>
        {isProcessing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 select-none"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 text-center space-y-6"
            >
              <div className="inline-flex relative">
                <div className="w-14 h-14 rounded-full border-4 border-slate-100 border-t-blue-600 animate-spin" />
                <Sparkles className="w-5 h-5 text-blue-500 absolute inset-0 m-auto animate-pulse" />
              </div>
              
              <div className="space-y-4">
                <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wide">Hệ thống trợ lý sư phạm AI</h3>
                <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto font-medium">{processingStatus}</p>
              </div>

              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-blue-600 h-1.5 rounded-full transition-all duration-300" 
                  style={{ width: `${processingProgress}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-400 font-extrabold tracking-widest">
                TIẾN ĐỘ: {processingProgress}%
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Core App footer status bar */}
      <footer className="h-12 bg-white border-t border-slate-200 px-6 flex items-center justify-between shrink-0 text-slate-600 select-none z-10">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400 uppercase font-extrabold tracking-tight">Trạng thái:</span>
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${integratedHtml ? "bg-green-500" : "bg-amber-500"}`}></span>
              <span className="text-xs font-bold">{integratedHtml ? "Đã soạn tích hợp AI hoàn tất" : "Đang chờ nhập tài liệu gốc"}</span>
            </span>
          </div>
          {originalFile && (
            <div className="w-40 h-1 bg-slate-100 rounded-full overflow-hidden border border-slate-200 hidden md:block">
              <div className="w-full h-full bg-blue-600"></div>
            </div>
          )}
        </div>
        
        <div className="flex gap-4 items-center text-xs">
          <span className="text-[10px] text-slate-400 font-medium">Phiên bản v2.1.0-stable</span>
          <div className="h-4 w-px bg-slate-200"></div>
          <div className="flex gap-1 text-left">
            <span className="text-xs font-semibold text-slate-550">File lưu:</span>
            <span className="font-mono text-blue-600 font-bold truncate max-w-[200px] md:max-w-xs">{`KHBD_Tich_hop_AI_${settings.lessonName.replace(/\s+/g, "_")}.docx`}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
