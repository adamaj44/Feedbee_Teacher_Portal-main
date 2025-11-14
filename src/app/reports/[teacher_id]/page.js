"use client"
import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import axios from "axios"
import { motion } from "framer-motion"

export default function Report() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { teacher_id } = useParams();
  const router = useRouter();

  async function getFeedbacks() {
    try {
      setLoading(true);
      const response = await axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/teacherResponse/${teacher_id}`);
      setFeedbacks(response.data.teacher_feedbacks);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getFeedbacks();
  }, []);

  // Format date string to a more readable format
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  // Check if feedback is still in progress
  const isInProgress = (expiryDate) => {
    const currentDate = new Date();
    const expiry = new Date(expiryDate);
    return currentDate < expiry;
  };

  // Navigate to results page for a specific feedback
  const navigateToResults = (feedbackId) => {
    router.push(`/feedback-results/${feedbackId}`);
  };

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const cardVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { 
      y: 0, 
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 12
      }
    },
    hover: { 
      y: -5,
      boxShadow: "0 10px 25px -5px rgba(124, 58, 237, 0.4)",
      borderColor: "#a855f7",
      transition: {
        type: "spring",
        stiffness: 400,
        damping: 10
      }
    }
  };

  const buttonVariants = {
    rest: { scale: 1 },
    hover: { 
      scale: 1.05,
      transition: {
        type: "spring",
        stiffness: 400,
        damping: 10
      }
    },
    tap: { scale: 0.95 }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6">
      <div className="max-w-7xl mx-auto">
        {loading ? (
          <motion.div 
            className="flex justify-center items-center h-64"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 rounded-full bg-purple-600 animate-pulse"></div>
              <div className="w-4 h-4 rounded-full bg-purple-500 animate-pulse delay-150"></div>
              <div className="w-4 h-4 rounded-full bg-purple-400 animate-pulse delay-300"></div>
              <span className="ml-2 text-purple-300 text-xl">Loading feedback data</span>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {feedbacks.map((item, index) => {
              const inProgress = isInProgress(item.expiryDate);
              
              return (
                <motion.div 
                  key={index} 
                  className="bg-gray-800/80 backdrop-blur-sm rounded-xl overflow-hidden shadow-lg border border-purple-800/50 transition-all duration-300"
                  variants={cardVariants}
                  whileHover="hover"
                >
                  <div className="p-6 space-y-5">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-purple-400"></div>
                        <span className="text-gray-300 text-md">Created</span>
                      </div>
                      <span className="text-amber-500 font-medium">{formatDate(item.createdAt)}</span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-purple-400"></div>
                        <span className="text-gray-300 text-md">Expires</span>
                      </div>
                      <span className="text-amber-500 font-medium">{formatDate(item.expiryDate)}</span>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-purple-400"></div>
                        <span className="text-gray-300 text-md">Questions</span>
                      </div>
                      <div className="bg-purple-900/30 rounded-full px-3 py-1">
                        <span className="text-white font-medium">{item.questions.length}</span>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-purple-400"></div>
                        <span className="text-gray-300 text-md">Semester</span>
                      </div>
                      <div className="bg-purple-900/30 rounded-full px-3 py-1">
                        <span className="text-white font-medium">{item.semester.semester_no}</span>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      {inProgress ? (
                        <motion.div 
                          className="w-full py-2 px-4 bg-gradient-to-r from-purple-600 to-purple-800 rounded-full text-center"
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ 
                            type: "spring",
                            stiffness: 500,
                            damping: 15,
                            delay: index * 0.1 + 0.5
                          }}
                        >
                          <span className="text-white font-medium">In Progress</span>
                        </motion.div>
                      ) : (
                        <motion.div 
                          className="w-full py-2 px-4 bg-gradient-to-r from-green-600 to-green-800 rounded-full text-center"
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ 
                            type: "spring",
                            stiffness: 500,
                            damping: 15,
                            delay: index * 0.1 + 0.5
                          }}
                        >
                          <span className="text-white font-medium">Completed</span>
                        </motion.div>
                      )}
                    </div>
                    
                    <motion.button
                      className={`w-full py-2 px-4 rounded-full text-white font-medium shadow-md hover:shadow-amber-500/20 active:translate-y-0.5 focus:outline-none ${
                        inProgress 
                          ? "bg-gradient-to-r from-amber-500 to-amber-600" 
                          : "bg-gradient-to-r from-amber-500 to-amber-600"
                      }`}
                      onClick={() => navigateToResults(item._id)}
                      variants={buttonVariants}
                      whileHover="hover"
                      whileTap="tap"
                    >
                      {inProgress ? "Track Current Results" : "View Final Results"}
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </div>
  );
}