"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, CheckCircle, AlertTriangle, PlayCircle, FastForward } from "lucide-react";

// Interfaces
interface Question {
  questionId: string;
  prompt: string;
  type: "mcq" | "subjective" | "coding";
  options: string[];
}

interface Section {
  sectionName: string;
  questions: Question[];
}

interface TestDetails {
    email: string;
    jobId: string;
    companyId: string;
    candidateCode: string;
    testStartTime: string;
    testDuration: number;
}

// The Component
export default function TestPageClient({ sections, testDetails }: { sections: Section[], testDetails: TestDetails }) {
  const router = useRouter();
  
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [displayTime, setDisplayTime] = useState<number>(testDetails.testDuration * 60);
  
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [view, setView] = useState<'instructions' | 'test' | 'transition'>('instructions');

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const warningTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const proctoringData = useRef({
    blurCount: 0,
    awayTimeSeconds: 0,
    awayTimestamp: null as number | null,
  });
  const testEndTime = useRef<number | null>(null);

  const allQuestions = useMemo(() => {
    return sections.flatMap((section) => section.questions);
  }, [sections]);

  useEffect(() => {
    const startTime = new Date(testDetails.testStartTime).getTime();
    const durationMs = testDetails.testDuration * 60 * 1000;
    testEndTime.current = startTime + durationMs;
  }, [testDetails]);

  useEffect(() => {
    if (view !== 'test' && view !== 'transition') return;
    const timer = setInterval(() => {
        if (testEndTime.current) {
            const now = Date.now();
            const remaining = Math.max(0, Math.round((testEndTime.current - now) / 1000));
            setDisplayTime(remaining);
            if (remaining <= 0) {
                clearInterval(timer);
                handleSubmit(true);
            }
        }
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (view !== 'test') return;
      const data = proctoringData.current;
      if (document.hidden) {
        data.awayTimestamp = Date.now();
        data.blurCount += 1;
        triggerWarning();
      } else {
        if (data.awayTimestamp) {
          const duration = Math.round((Date.now() - data.awayTimestamp) / 1000);
          data.awayTimeSeconds += duration;
          data.awayTimestamp = null;
        }
      }
    };
    const handleFullscreenChange = () => {
        if (!document.fullscreenElement && view === 'test') {
            proctoringData.current.blurCount += 1;
            triggerWarning();
        }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current);
    };
  }, [view]);

  const triggerWarning = () => {
    if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current);
    setShowWarning(true);
    warningTimeoutRef.current = setTimeout(() => setShowWarning(false), 4000);
  };

  const handleStartTest = async () => {
    try {
      await document.documentElement.requestFullscreen();
      setView('transition');
    } catch (err) {
      alert("Fullscreen mode is required to start the test. Please enable it in your browser settings.");
    }
  };

  const handleChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async (isAutoSubmit = false) => {
    if (document.fullscreenElement) {
        document.exitFullscreen();
    }
    const { email, jobId, companyId, candidateCode } = testDetails;
    
    if (!email || !jobId || !companyId || !candidateCode) {
        console.error("Missing test details for submission.");
        return;
    }
    const { blurCount, awayTimeSeconds } = proctoringData.current;
    await fetch("/api/submit-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        jobId,
        companyId,
        candidateCode,
        answers: Object.entries(answers).map(([questionId, answer]) => ({
          questionId,
          answer,
        })),
        blurCount,
        awayTimeSeconds,
      }),
    });
    
    // --- THIS IS THE FIX ---
    // Replace the current history entry instead of pushing a new one
    router.replace("/thank-you");
  };

  const handleNext = () => {
    const currentSection = sections[currentSectionIndex];
    const isLastQuestionInSection = currentQuestionIndex === currentSection.questions.length - 1;
    const isLastSection = currentSectionIndex === sections.length - 1;

    if (isLastQuestionInSection && !isLastSection) {
      setCurrentSectionIndex(prev => prev + 1);
      setCurrentQuestionIndex(0);
      setView('transition');
    } else if (!isLastQuestionInSection) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };
  
  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const jumpToQuestion = (index: number) => {
    const currentSection = sections[currentSectionIndex];
    if (index >= 0 && index < currentSection.questions.length) {
      setCurrentQuestionIndex(index);
    }
  }
  
  const [acknowledged, setAcknowledged] = useState(false);
  
  const handleStartSection = () => {
    setView('test');
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  if (view === 'instructions') {
   return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-center p-4">
        <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl max-w-3xl w-full border border-gray-700">
          <h1 className="text-4xl font-bold text-white mb-6">
            Welcome to Your Assessment
          </h1>

          <p className="text-gray-300 text-lg mb-6">
            Candidate: <span className="font-semibold">{testDetails.email}</span>
          </p>

          <p className="text-gray-300 text-lg mb-6">
            Please read the instructions carefully before starting. Once you
            begin, the test will run continuously and cannot be paused.
          </p>

          <div className="text-left bg-gray-900 p-6 rounded-xl border border-gray-700 shadow-inner space-y-4 mb-6">
            <h2 className="text-xl font-semibold text-teal-400 mb-2">
              Instructions
            </h2>
            <ul className="list-disc list-inside text-gray-300 space-y-2 text-base">
              <li>
                The test contains <strong>{sections.length}</strong> sections
                with multiple questions each.
              </li>
              <li>
                You must remain in <strong>fullscreen mode</strong> throughout
                the test.
              </li>
              <li>
                Switching tabs or exiting fullscreen will be recorded and may
                result in disqualification.
              </li>
              <li>
                The test is <strong>time-bound</strong>. The timer will not pause
                between sections.
              </li>
              <li>
                Once you complete a section, you <strong>cannot go back</strong>{" "}
                to it.
              </li>
              <li>Answer all questions carefully before submitting.</li>
            </ul>
          </div>

          <div className="flex items-center justify-center gap-2 mb-4">
            <input
              type="checkbox"
              id="acknowledge"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="h-5 w-5 text-teal-500 border-gray-600 rounded focus:ring-2 focus:ring-teal-400"
            />
            <label
              htmlFor="acknowledge"
              className="text-gray-300 text-sm cursor-pointer"
            >
              I have read and understood the instructions.
            </label>
          </div>

          <button
            onClick={handleStartTest}
            disabled={!acknowledged}
            className={`${
              acknowledged
                ? "bg-teal-600 hover:bg-teal-700 hover:scale-105"
                : "bg-gray-700 opacity-50 cursor-not-allowed"
            } text-white font-bold px-8 py-4 rounded-lg transition-transform flex items-center justify-center gap-3 mx-auto text-xl`}
          >
            <PlayCircle size={28} />
            Start Test in Fullscreen
          </button>
        </div>
      </div>
    );
  }

  if (view === 'transition') {
      const isFirstSection = currentSectionIndex === 0;
      const upcomingSectionName = sections[currentSectionIndex]?.sectionName;
      const previousSectionName = sections[currentSectionIndex - 1]?.sectionName;

      return (
          <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center text-center p-4">
              <div className="fixed top-5 right-5 text-white px-4 py-2 rounded-full text-lg font-bold shadow-lg bg-gray-700">
                  ⏱ {formatTime(displayTime)}
              </div>
              <div>
                  {isFirstSection ? (
                    <h1 className="text-4xl font-bold text-white mb-4">The first section is about to begin.</h1>
                  ) : (
                    <h1 className="text-4xl font-bold text-white mb-4">You have completed the {previousSectionName} section.</h1>
                  )}
                  <p className="text-gray-300 text-xl max-w-2xl mx-auto mb-8">
                      Next up: <span className="font-bold text-teal-400">{upcomingSectionName}</span>.
                  </p>
                  <button onClick={handleStartSection} className="bg-teal-600 text-white font-bold px-8 py-4 rounded-lg hover:bg-teal-700 transition-transform hover:scale-105 flex items-center justify-center gap-3 mx-auto text-xl">
                      {isFirstSection ? <PlayCircle size={28} /> : <FastForward size={28} />}
                      {isFirstSection ? "Start First Section" : "Continue to Next Section"}
                  </button>
              </div>
          </div>
      )
  }

  const currentSection = sections[currentSectionIndex];
  const currentQuestion = currentSection?.questions[currentQuestionIndex];
  
  if (!currentQuestion) {
      return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center">
            <p className="text-xl text-gray-400">Loading question...</p>
        </div>
      )
  }

  const answeredCount = Object.keys(answers).filter(k => answers[k]).length;
  const progress = allQuestions.length > 0 ? (answeredCount / allQuestions.length) * 100 : 0;
  const isLastQuestionOverall = (currentSectionIndex === sections.length - 1) && (currentQuestionIndex === currentSection.questions.length - 1);
  
  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col items-center p-4 sm:p-6 lg:p-8">
      {showWarning && (
        <div className="fixed top-5 right-5 bg-red-600 text-white p-4 rounded-lg shadow-lg z-50 flex items-center gap-3 animate-pulse">
            <AlertTriangle size={24} />
            <div>
                <p className="font-bold">Warning!</p>
                <p className="text-sm">Activity outside the test tab is being recorded.</p>
            </div>
        </div>
      )}
      <div className="w-full max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-4 gap-4 flex-wrap">
          <h1 className="text-3xl font-bold text-gray-100">{currentSection.sectionName}</h1>
          <span className="text-lg font-semibold text-gray-400 bg-gray-800 px-4 py-1 rounded-lg">
            Section {currentSectionIndex + 1} of {sections.length}
          </span>
          <div className={`text-white px-4 py-2 rounded-full text-lg font-bold shadow-lg transition-all ${displayTime < 300 ? 'bg-red-500' : 'bg-gray-700'}`}>
            ⏱ {formatTime(displayTime)}
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
                <div className="bg-gray-800 rounded-2xl shadow-lg border border-gray-700 p-6 sm:p-8 min-h-[550px] flex flex-col">
                    <div className="flex-grow">
                        <p className="text-sm font-semibold text-teal-400 mb-2">
                          Question {currentQuestionIndex + 1} of {currentSection.questions.length} (in this section)
                        </p>
                        <p className="text-xl font-medium text-gray-100 mb-6 min-h-[60px]">
                            {currentQuestion.prompt}
                        </p>
                        <div className="space-y-3">
                            {currentQuestion.type === "mcq" ? (
                                currentQuestion.options.map((opt: string, idx: number) => (
                                    <label key={idx} className="flex items-center p-4 rounded-lg border-2 border-gray-600 cursor-pointer hover:border-teal-500 hover:bg-gray-700 transition-all has-[:checked]:bg-teal-900/50 has-[:checked]:border-teal-500 has-[:checked]:ring-2 has-[:checked]:ring-teal-800">
                                        <input
                                            type="radio"
                                            name={currentQuestion.questionId}
                                            value={opt}
                                            onChange={(e) => handleChange(currentQuestion.questionId, e.target.value)}
                                            checked={answers[currentQuestion.questionId] === opt}
                                            className="h-5 w-5 accent-teal-500 bg-gray-600 focus:ring-teal-500"
                                        />
                                        <span className="ml-4 text-gray-300 font-medium">{opt}</span>
                                    </label>
                                ))
                            ) : (
                                <textarea
                                    name={currentQuestion.questionId}
                                    placeholder="Type your detailed answer here..."
                                    className="w-full bg-gray-700 border-2 border-gray-600 p-3 rounded-lg shadow-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition"
                                    rows={10}
                                    value={answers[currentQuestion.questionId] || ""}
                                    onChange={(e) => handleChange(currentQuestion.questionId, e.target.value)}
                                />
                            )}
                        </div>
                    </div>
                    <div className="mt-8 pt-6 border-t border-gray-700 flex justify-between items-center">
                        <button
                            onClick={handlePrev}
                            disabled={currentQuestionIndex === 0}
                            className="flex items-center gap-2 bg-gray-700 border-2 border-gray-600 text-gray-300 font-semibold px-6 py-2 rounded-lg hover:bg-gray-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ChevronLeft size={20} /> Previous
                        </button>
                        {isLastQuestionOverall ? (
                          <button onClick={() => setShowSubmitModal(true)} className="flex items-center gap-2 bg-green-600 text-white font-semibold px-6 py-2 rounded-lg hover:bg-green-700 transition shadow-md hover:shadow-lg">
                              <CheckCircle size={20} /> Finish & Submit
                          </button>
                        ) : (
                          <button onClick={handleNext} className="flex items-center gap-2 bg-teal-600 text-white font-semibold px-6 py-2 rounded-lg hover:bg-teal-700 transition shadow-md hover:shadow-lg">
                              Next <ChevronRight size={20} />
                          </button>
                        )}
                    </div>
                </div>
            </div>
            <div className="lg:col-span-1">
                <div className="bg-gray-800 rounded-2xl shadow-lg border border-gray-700 p-6">
                    <h3 className="text-lg font-bold text-gray-100 mb-4">Question Palette ({currentSection.sectionName})</h3>
                    <div className="grid grid-cols-5 gap-2">
                        {currentSection.questions.map((q, index) => (
                            <button
                                key={q.questionId}
                                onClick={() => jumpToQuestion(index)}
                                className={`h-10 w-10 rounded-md flex items-center justify-center font-bold text-sm transition-all
                                    ${index === currentQuestionIndex 
                                        ? 'bg-teal-500 text-white ring-2 ring-offset-2 ring-offset-gray-800 ring-teal-400' 
                                        : answers[q.questionId] 
                                            ? 'bg-green-800/50 text-green-300 hover:bg-green-700/50' 
                                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                    }`}
                            >
                                {index + 1}
                            </button>
                        ))}
                    </div>
                    <div className="mt-6 pt-6 border-t border-gray-700">
                        <h3 className="text-lg font-bold text-gray-100 mb-2">Overall Progress</h3>
                        <p className="text-sm text-gray-400 mb-2">{answeredCount} of {allQuestions.length} total questions answered.</p>
                        <div className="w-full bg-gray-700 rounded-full h-2.5">
                            <div className="bg-green-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </div>
      {showSubmitModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 rounded-xl shadow-2xl p-8 max-w-md w-full text-center border border-gray-700">
                <AlertTriangle className="mx-auto h-12 w-12 text-amber-400" />
                <h2 className="text-2xl font-bold text-gray-100 mt-4">Confirm Submission</h2>
                <p className="text-gray-400 mt-2">
                    You have answered {answeredCount} out of {allQuestions.length} questions. Are you sure you want to submit?
                </p>
                <div className="mt-6 flex justify-center gap-4">
                    <button onClick={() => setShowSubmitModal(false)} className="px-6 py-2 rounded-lg bg-gray-600 text-gray-200 font-semibold hover:bg-gray-500">Go Back</button>
                    <button onClick={() => handleSubmit()} className="px-6 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700">Yes, Submit</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}