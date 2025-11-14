"use client";
import { motion, AnimatePresence } from "framer-motion";
import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import axios from "axios";

export default function GetComments() {
  const [teacher_id, setTeacher_id] = useState("");
  const [comments, setComments] = useState([]);
  const { user } = useUser();

  useEffect(() => {
    async function fetchTeacher() {
      if (user && teacher_id === "") {
        const email = user?.emailAddresses[0]?.emailAddress;
        if (!email) return;
        try {
          const response = await axios.get(
            `${process.env.NEXT_PUBLIC_BACKEND_URL}/getTeacher/${email}`
          );
          setTeacher_id(response.data.isValid[0]._id);
        } catch (error) {
          console.error(error.message);
        }
      }
    }

    async function fetchComments() {
      if (teacher_id) {
        try {
          const response = await axios.get(
            `${process.env.NEXT_PUBLIC_BACKEND_URL}/getTeacherComments/${teacher_id}`
          );
          setComments(response.data.response);
        } catch (error) {
          console.error(error.message);
        }
      }
    }
    fetchTeacher();
    fetchComments();
  }, [user, teacher_id]);

  return (
    <div className="w-full min-h-screen bg-gradient-to-br from-gray-900 to-black p-6 flex flex-col items-center justify-center">
      <AnimatePresence>
        {comments.map((item, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.9 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
            className="w-[500px] max-w-full bg-white/10 backdrop-blur-md shadow-2xl border border-white/20 rounded-xl p-5 mb-5 transform hover:scale-105 transition-all"
          >
            <div className="flex flex-row justify-between items-center border-b border-white/20 pb-2 mb-2">
              <h1 className="text-white font-bold text-2xl">Anonymous</h1>
              <h1 className="font-semibold text-white text-sm">
                <span className="text-amber-500">Created At: </span>
                {item.createdAt.split("T")[0]}
              </h1>
            </div>
            <motion.p
              className="text-white font-medium text-lg h-[50px] overflow-y-auto"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: index * 0.2 }}
            >
              {item.comment}
            </motion.p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}