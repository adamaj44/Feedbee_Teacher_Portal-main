"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash} from "lucide-react";
import { ComboboxDemo } from "../../../../utility/dropdown";
import { useParams } from "next/navigation";
import { CalendarDemo } from "../../../../utility/expirydate";
import axios from "axios";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.NEXT_PUBLIC_GEMINI_API);

const generateFeedbackSchema = {
  name: "generateQuestions",
  parameters: {
    type: "object",
    description: "Generate feedback questions specifically for BTech faculty.",
    properties: {
      count: {
        type: "number",
        description: "Number of feedback questions to generate (up to 30)."
      },
      topic: {
        type: "string",
        description: "Specific topic or aspect for feedback questions."
      }
    },
    required: ["count"]
  }
};

const submitFeedbackSchema = {
  name: "submitFeedback",
  parameters: {
    type: "object",
    description: "Submit the feedback after review.",
    properties: {
      teacher_id: { type: "string" },
      semester: { type: "string" },
      questions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            text: { type: "string" },
            options: { type: "array", items: { type: "string" } }
          }
        }
      },
      expiry_date: { type: "string" }
    },
    required: ["teacher_id", "semester", "questions", "expiry_date"]
  }
};

export default function FeedbackForm() {

  const { teacher_id } = useParams();
  const [questions, setQuestions] = useState([]);
  const [creating, setCreating] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [semester, setSemester] = useState("");
  const [expdate, setDate] = useState(new Date());
  const [message, setMessage] = useState("");
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chat = useRef(null);
  // Add state to store AI communication history
  const [aiCommunicationHistory, setAiCommunicationHistory] = useState([]);

  const systemInstructions = `
    You are a specialized AI assistant for creating academic feedback forms. Follow these rules:
    1. Always use function calls when generating questions or submitting feedback
    2. Generate up to 30 questions when requested, supporting large batches of questions
    3. Questions should cover teaching quality, course content, and student engagement
    4. Use professional but clear language suitable for academic feedback
    5. Always confirm with user before finalizing questions
    6. Maintain default options for each question unless specified otherwise
    7. Be capable of generating specific question counts when requested (5, 10, 20, 30 etc.)
  `;

  useEffect(() => {
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-pro",
      systemInstruction: systemInstructions,
      tools: {
        functionDeclarations: [generateFeedbackSchema, submitFeedbackSchema],
      },
    });
    chat.current = model.startChat();
  }, []);

  const defaultOptions = ["Excellent", "Good", "Average", "Needs Improvement"];

  const addQuestion = () => {
    setQuestions([...questions, { text: "", options: [...defaultOptions] }]);
  };

  const updateQuestionText = (index, newText) => {
    setQuestions(prev =>
      prev.map((q, i) => (i === index ? { ...q, text: newText } : q))
    );
  };

  const removeQuestion = index => {
    setQuestions(prev => prev.filter((_, i) => i !== index));
  };

  const updateOptionText = (qIndex, optIndex, newText) => {
    setQuestions(prev =>
      prev.map((q, i) =>
        i === qIndex
          ? {
              ...q,
              options: q.options.map((opt, j) =>
                j === optIndex ? newText : opt
              )
            }
          : q
      )
    );
  };

  const addOption = qIndex => {
    setQuestions(prev =>
      prev.map((q, i) =>
        i === qIndex ? { ...q, options: [...q.options, "New Option"] } : q
      )
    );
  };

  const removeOption = (qIndex, optIndex) => {
    setQuestions(prev =>
      prev.map((q, i) =>
        i === qIndex
          ? { ...q, options: q.options.filter((_, j) => j !== optIndex) }
          : q
      )
    );
  };

  const submitFeedback = async () => {
    if (questions.length === 0 || questions.some(q => q.text.trim() === "")) {
      alert("Please add at least one question and ensure all questions have text.");
      return;
    }

    const currentDate = new Date();
    if (expdate < currentDate) {
      alert("Expiry date cannot be in the past. Please select a valid date.");
      return;
    }

    const numericSemester = parseInt(semester.replace(/[^0-9]/g, ""), 10) || 0;

    try {
      const semesterResponse = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/feedbackSemester/${numericSemester}`
      );
      const sem_id = semesterResponse.data.response[0]._id;

      const feedbackData = {
        teacher_id,
        semester: sem_id,
        questions,
        expiry_date: expdate.toISOString().split("T")[0]
      };

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/add-feedback`,
        feedbackData
      );
      setMessage("Feedback submitted successfully!");
    } catch (error) {
      setMessage("Error submitting feedback");
      console.error(error);
    }

    setShowPopup(true);
    setTimeout(() => setShowPopup(false), 3000);
  };

  const generateQuestions = async ({ count = 3, topic = "general feedback" }) => {
    setLoading(true);
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Generate ${count} clear, professional feedback questions about ${topic} for BTech faculty. 
        Please number them (1. 2. 3...) and make each question unique and specific.
        Ensure questions are varied and cover different aspects of ${topic}.
        Return only the questions without any extra text.`;

      // For large question counts, break into batches to improve reliability
      const batchSize = 10;
      let generatedQuestions = [];
      
      if (count <= batchSize) {
        // Single batch generation for smaller counts
        const result = await model.generateContent(prompt);
        const text = result.response.text();
        
        // Store AI communication in history
        setAiCommunicationHistory(prev => [
          ...prev,
          {
            timestamp: new Date(),
            prompt,
            response: text,
            type: 'question-generation'
          }
        ]);
        
        generatedQuestions = text
          .split("\n")
          .map(q => q.replace(/^\d+\.\s*/, "").trim())
          .filter(q => q.length > 0);
      } else {
        // Multi-batch generation for larger counts
        const batches = Math.ceil(count / batchSize);
        let tempProgress = `Generating ${count} questions in ${batches} batches...`;
        setChatMessages(prev => [...prev, { text: tempProgress, isUser: false }]);
        
        for (let i = 0; i < batches; i++) {
          const batchCount = Math.min(batchSize, count - i * batchSize);
          const batchPrompt = `Generate ${batchCount} clear, professional feedback questions about ${topic} for BTech faculty. 
            These are questions ${i * batchSize + 1} to ${i * batchSize + batchCount} of a total ${count} questions.
            Make them unique and ensure they don't repeat previous questions.
            Number them and return only the questions without any extra text.`;
          
          const batchResult = await model.generateContent(batchPrompt);
          const batchText = batchResult.response.text();
          
          // Store batch communication in history
          setAiCommunicationHistory(prev => [
            ...prev,
            {
              timestamp: new Date(),
              prompt: batchPrompt,
              response: batchText,
              type: 'question-generation-batch'
            }
          ]);
          
          const batchQuestions = batchText
            .split("\n")
            .map(q => q.replace(/^\d+\.\s*/, "").trim())
            .filter(q => q.length > 0);
          
          generatedQuestions = [...generatedQuestions, ...batchQuestions];
          
          // Update progress in chat
          tempProgress = `Generated batch ${i+1}/${batches} (${generatedQuestions.length}/${count} questions)`;
          setChatMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1] = { text: tempProgress, isUser: false };
            return newMessages;
          });
        }
      }

      // Trim to exact count requested
      generatedQuestions = generatedQuestions.slice(0, count);

      // Create questions with default options
      const questionsWithOptions = generatedQuestions.map(text => ({
        text,
        options: [...defaultOptions]
      }));

      // Update the questions state with the generated questions
      setQuestions(questionsWithOptions);
      
      // Automatically display the feedback form when questions are generated
      setCreating(true);
      
      return generatedQuestions;
    } catch (error) {
      console.error("Generation error:", error);
      
      // Store error in communication history
      setAiCommunicationHistory(prev => [
        ...prev,
        {
          timestamp: new Date(),
          error: error.toString(),
          type: 'error'
        }
      ]);
      
      return [];
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!userInput.trim() || loading) return;

    const newMessages = [...chatMessages, { text: userInput, isUser: true }];
    setChatMessages(newMessages);
    
    // Store the user message in communication history
    setAiCommunicationHistory(prev => [
      ...prev,
      {
        timestamp: new Date(),
        message: userInput,
        source: 'user'
      }
    ]);
    
    setUserInput("");
    setLoading(true);

    try {
      // Check for direct question count requests (e.g., "generate 30 questions")
      const countMatch = userInput.match(/(\d+)\s*questions/i);
      if (countMatch) {
        const requestedCount = parseInt(countMatch[1], 10);
        if (requestedCount > 0 && requestedCount <= 30) {
          // Extract topic if mentioned
          let topic = "general feedback";
          const topicMatch = userInput.match(/about\s+([^.!?]+)/i);
          if (topicMatch) {
            topic = topicMatch[1].trim();
          }
          
          setChatMessages(prev => [
            ...prev, 
            { text: `Generating ${requestedCount} questions about ${topic}...`, isUser: false }
          ]);
          
          const generated = await generateQuestions({ count: requestedCount, topic });
          
          setChatMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1] = { 
              text: `Successfully generated ${generated.length} questions about ${topic}. You can review and edit them in the form.`, 
              isUser: false 
            };
            return newMessages;
          });
          
          setCreating(true);
          setLoading(false);
          return;
        }
      }

      const result = await chat.current.sendMessage(userInput);
      const functionCall = result.response.functionCalls?.[0];

      if (functionCall) {
        // Store function call in communication history
        setAiCommunicationHistory(prev => [
          ...prev,
          {
            timestamp: new Date(),
            functionCall: functionCall.name,
            args: functionCall.args,
            source: 'ai'
          }
        ]);

        switch (functionCall.name) {
          case "generateQuestions":
            // Extract count from function args, default to 5
            const count = functionCall.args.count || 5;
            const topic = functionCall.args.topic || "general feedback";
            
            setChatMessages(prev => [
              ...prev, 
              { text: `Generating ${count} questions about ${topic}...`, isUser: false }
            ]);
            
            const generated = await generateQuestions({ count, topic });
            
            setChatMessages(prev => {
              const newMessages = [...prev];
              newMessages[newMessages.length - 1] = { 
                text: `Successfully generated ${generated.length} questions about ${topic}. You can review and edit them in the form.`, 
                isUser: false 
              };
              return newMessages;
            });
            
            // Make sure the feedback form is visible with the generated questions
            setCreating(true);
            break;
          case "submitFeedback":
            await submitFeedback();
            setChatMessages(prev => [
              ...prev,
              { text: "Feedback submitted successfully!", isUser: false }
            ]);
            break;
          default:
            setChatMessages(prev => [
              ...prev,
              { text: "Action not recognized", isUser: false }
            ]);
        }
      } else {
        const text = result.response.text();
        
        // Check if the response contains a request to generate questions
        if (text.toLowerCase().includes("generate") && text.toLowerCase().includes("question")) {
          // Extract count from the text if possible, default to 5
          let count = 5;
          const countMatch = text.match(/(\d+)/);
          if (countMatch) {
            count = parseInt(countMatch[1], 10);
          }
          
          // Extract topic if mentioned
          let topic = "general feedback";
          const topicMatch = text.match(/about\s+([^.!?]+)/i);
          if (topicMatch) {
            topic = topicMatch[1].trim();
          }
          
          // Show generation in progress
          setChatMessages(prev => [
            ...prev, 
            { text: `Generating ${count} questions about ${topic}...`, isUser: false }
          ]);
          
          // Generate questions
          const generated = await generateQuestions({ count, topic });
          
          // Update chat with confirmation
          setChatMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1] = {
              text: `Successfully generated ${generated.length} questions about ${topic}. You can review and edit them in the form.`,
              isUser: false
            };
            return newMessages;
          });
          
          // Make the form visible
          setCreating(true);
        } else {
          // Store AI response in communication history
          setAiCommunicationHistory(prev => [
            ...prev,
            {
              timestamp: new Date(),
              message: text,
              source: 'ai'
            }
          ]);
          
          setChatMessages(prev => [...prev, { text, isUser: false }]);
        }
      }
    } catch (error) {
      console.error("Chat error:", error);
      
      // Store error in communication history
      setAiCommunicationHistory(prev => [
        ...prev,
        {
          timestamp: new Date(),
          error: error.toString(),
          type: 'chat-error'
        }
      ]);
      
      setChatMessages(prev => [
        ...prev,
        { text: "Error processing request. Please try again.", isUser: false }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Generate questions directly from button
  const handleDirectGeneration = () => {
    if (!semester) {
      alert("Please select a semester first.");
      return;
    }
    
    // Show loading message
    setChatMessages(prev => [
      ...prev, 
      { text: "Generating standard feedback questions...", isUser: false }
    ]);
    
    setShowChat(true);
    
    // Generate default questions
    generateQuestions({ count: 5, topic: "teaching quality and course content" });
  };

  return (
    <div className="w-full min-h-screen bg-gray-900 flex flex-col items-center p-8 text-white relative">
      <div className="flex flex-row gap-8 items-center mb-8 flex-wrap">
        <ComboboxDemo
          teacher_id={teacher_id}
          semester={semester}
          setSemester={setSemester}
        />
        <div className="bg-gray-800 p-4 rounded-lg shadow-md border border-gray-700">
          <CalendarDemo expdate={expdate} setDate={setDate} />
        </div>
      </div>

      <div className="flex gap-4 mb-8">
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button
            onClick={() => {
              if (!semester) {
                alert("Please select a semester first.");
                return;
              }
              setCreating(!creating);
              // If closing the form, reset questions
              if (creating) {
                setQuestions([]);
              }
            }}
            className={`border border-gray-500 ${
              semester ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-700 cursor-not-allowed"
            } text-white px-8 py-3 rounded-full`}
          >
            {creating ? "Close Form" : "Create Feedback Manually"}
          </Button>
        </motion.div>
        
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button
            onClick={handleDirectGeneration}
            className={`border border-gray-500 ${
              semester ? "bg-purple-600 hover:bg-purple-700" : "bg-gray-700 cursor-not-allowed"
            } text-white px-8 py-3 rounded-full`}
            disabled={!semester}
          >
            <Plus className="mr-2 h-4 w-4" />
            Generate Standard Questions
          </Button>
        </motion.div>
      </div>

      <AnimatePresence>
        {creating && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="mt-8 w-full max-w-3xl bg-gray-800 p-6 rounded-xl shadow-xl"
          >
            <h2 className="text-2xl font-bold mb-6 text-blue-400">
              Feedback Questions ({questions.length})
            </h2>
            
            {questions.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <p>No questions yet. Add questions manually or use the AI Assistant to generate questions.</p>
                <Button
                  onClick={addQuestion}
                  className="mt-4 bg-green-600 hover:bg-green-700"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add First Question
                </Button>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto pr-2">
                {questions.map((q, qIndex) => (
                  <motion.div
                    key={qIndex}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: Math.min(qIndex * 0.05, 0.5) }}
                    className="mb-6 p-4 bg-gray-700 rounded-lg"
                  >
                    <div className="flex gap-3 mb-4">
                      <div className="bg-blue-700 text-white rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0">
                        {qIndex + 1}
                      </div>
                      <Input
                        value={q.text}
                        onChange={e => updateQuestionText(qIndex, e.target.value)}
                        placeholder="Enter question..."
                        className="flex-1 bg-gray-800 border-gray-600"
                      />
                      <Button
                        onClick={() => removeQuestion(qIndex)}
                        variant="destructive"
                        size="sm"
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mb-3">
                      {q.options.map((opt, optIndex) => (
                        <div key={optIndex} className="flex items-center gap-2">
                          <Input
                            value={opt}
                            onChange={e => updateOptionText(qIndex, optIndex, e.target.value)}
                            className="bg-gray-800 border-gray-600"
                          />
                          <Button
                            onClick={() => removeOption(qIndex, optIndex)}
                            variant="ghost"
                            size="sm"
                          >
                            <Trash className="h-4 w-4 text-red-400" />
                          </Button>
                        </div>
                      ))}
                    </div>

                    <Button
                      onClick={() => addOption(qIndex)}
                      variant="secondary"
                      size="sm"
                      className="w-full"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Option
                    </Button>
                  </motion.div>
                ))}
              </div>
            )}

            <div className="flex gap-4 mt-6">
              <Button onClick={addQuestion} className="bg-green-600 hover:bg-green-700">
                <Plus className="mr-2 h-4 w-4" />
                Add Question
              </Button>
              <Button 
                onClick={submitFeedback} 
                className="bg-purple-600 hover:bg-purple-700"
                disabled={questions.length === 0}
              >
                Submit Feedback
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPopup && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-8 right-8 bg-blue-600 text-white px-6 py-3 rounded-lg"
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showChat && (
          <motion.div
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className="fixed bottom-24 right-8 w-96 bg-gray-800 rounded-lg shadow-xl border border-gray-700"
          >
            <div className="flex justify-between items-center p-3 bg-gray-700 rounded-t-lg">
              <h3 className="font-medium">AI Feedback Assistant</h3>
              <Button
                onClick={() => setShowChat(false)}
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white"
              >
                ×
              </Button>
            </div>
            <div className="h-64 overflow-y-auto p-4 space-y-3">
              {chatMessages.length === 0 ? (
                <div className="text-center p-4 text-gray-400">
                  <p className="mb-2">Hi! I can help create feedback questions.</p>
                  <p>Try asking:</p>
                  <ul className="text-gray-500 mt-2 space-y-1 text-left">
                    <li>"Generate 5 questions about teaching quality"</li>
                    <li>"Create 10 questions about course materials"</li>
                    <li>"Generate 30 feedback questions for student engagement"</li>
                  </ul>
                </div>
              ) : (
                chatMessages.map((msg, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-lg ${
                      msg.isUser
                        ? "bg-blue-600 ml-8"
                        : "bg-gray-700 mr-8"
                    }`}
                  >
                    {msg.text}
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-gray-700">
              <div className="flex gap-2">
                <Input
                  value={userInput}
                  onChange={e => setUserInput(e.target.value)}
                  placeholder="Ask AI to create questions..."
                  className="flex-1 bg-gray-700 border-gray-600"
                  disabled={loading}
                  onKeyDown={e => e.key === "Enter" && sendMessage()}
                />
                <Button 
                  onClick={sendMessage} 
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={loading}
                >
                  {loading ? "..." : "Send"}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}