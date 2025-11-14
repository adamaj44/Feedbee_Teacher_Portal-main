"use client";
import { motion } from "framer-motion";

export default function ChatUI({teacher_id}) {
  return (
    <div className="flex flex-col gap-[2px] bg-gray-900 text-white p-2 h-[300px]">
      {/* Chat container */}
      <div className="flex-grow max-h-[260px] overflow-y-auto space-y-3 pb-1">
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="flex justify-end"
        >
          <div className="bg-blue-500 text-white p-3 rounded-lg max-w-xs">
            Hello AI, how are you?
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="flex justify-start"
        >
          <div className="bg-gray-700 p-3 rounded-lg max-w-xs">
            I'm good! How can I assist you?
          </div>
        </motion.div>
      </div>

      {/* Input field */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex items-center bg-gray-800 p-1 rounded-lg flex-shrink-0"
      >
        <input
          type="text"
          placeholder="Use AI to generate feedbacks"
          className="flex-1 bg-transparent text-white px-3 py-1 focus:outline-none"
        />
        <a href={`/feedback/${teacher_id}`}><motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg ml-2"
        >
          Ask AI
        </motion.button></a>
      </motion.div>
    </div>
  );
}
