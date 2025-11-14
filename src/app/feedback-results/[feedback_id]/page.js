"use client";
import axios from "axios";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  PieChart,
  Pie,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function FeedbackResults() {
  const { feedback_id } = useParams();
  const [studentResponse, setStudentResponse] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [aggregatedData, setAggregatedData] = useState({});

  // Enhanced color palette for dark theme
  const RATING_COLORS = {
    Excellent: "#10b981", // emerald-500
    Good: "#3b82f6", // blue-500
    Average: "#f59e0b", // amber-500
    Poor: "#ef4444", // red-500
    "Very Poor": "#7f1d1d", // red-900
  };

  async function fetchStudentResponse() {
    try {
      setLoading(true);
      const response = await axios(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/answerResponse/${feedback_id}`
      );
      setStudentResponse(response.data.student_response);
      processData(response.data.student_response);
      setError(null);
    } catch (error) {
      console.log("Error fetching data:", error);
      setError("Failed to fetch student responses. Please try again later.");
    } finally {
      setLoading(false);
    }
  }

  // Process the student response data to prepare for visualization
  const processData = (data) => {
    if (!data || data.length === 0) return;

    // Count responses by option
    const optionCounts = {
      Excellent: 0,
      Good: 0,
      Average: 0,
      Poor: 0,
      "Very Poor": 0,
    };
    const questionStats = {};
    const responsesByStudent = {};

    // Process each student's responses
    data.forEach((student, studentIndex) => {
      if (student.responses && Array.isArray(student.responses)) {
        // Track each student's average rating
        let studentTotal = 0;

        student.responses.forEach((response) => {
          // Count overall responses
          if (optionCounts.hasOwnProperty(response.selectedOption)) {
            optionCounts[response.selectedOption]++;
          }

          // Calculate student's average (for radar chart)
          const scoreMap = {
            Excellent: 5,
            Good: 4,
            Average: 3,
            Poor: 2,
            "Very Poor": 1,
          };
          studentTotal += scoreMap[response.selectedOption] || 3;

          // Gather stats by question
          if (!questionStats[response.questionId]) {
            questionStats[response.questionId] = {
              questionId: response.questionId,
              shortId: `Q${Object.keys(questionStats).length + 1}`,
              Excellent: 0,
              Good: 0,
              Average: 0,
              Poor: 0,
              "Very Poor": 0,
              totalResponses: 0,
            };
          }

          questionStats[response.questionId][response.selectedOption]++;
          questionStats[response.questionId].totalResponses++;
        });

        // Store student's average score
        responsesByStudent[`Student ${studentIndex + 1}`] = (
          studentTotal / student.responses.length
        ).toFixed(2);
      }
    });

    // Convert option counts to array for pie chart
    const optionCountsArray = Object.keys(optionCounts)
      .filter((key) => optionCounts[key] > 0) // Only include options with responses
      .map((key) => ({
        option: key,
        count: optionCounts[key],
        percentage: (
          (optionCounts[key] /
            Object.values(optionCounts).reduce((a, b) => a + b, 0)) *
          100
        ).toFixed(1),
      }));

    // Convert question stats to array and calculate metrics
    const questionStatsArray = Object.values(questionStats).map((question) => {
      const scoreMap = {
        Excellent: 5,
        Good: 4,
        Average: 3,
        Poor: 2,
        "Very Poor": 1,
      };
      let weightedSum = 0;
      let count = 0;

      Object.keys(scoreMap).forEach((option) => {
        weightedSum += question[option] * scoreMap[option];
        count += question[option];
      });

      const averageScore = count > 0 ? (weightedSum / count).toFixed(2) : 0;

      return {
        ...question,
        averageScore: parseFloat(averageScore),
        satisfaction: parseFloat(
          (
            ((question.Excellent + question.Good) / question.totalResponses) *
            100
          ).toFixed(1)
        ),
      };
    });

    // Sort questions by ID for consistency
    questionStatsArray.sort((a, b) => a.questionId.localeCompare(b.questionId));

    // Prepare radar chart data for student comparison
    const radarData = questionStatsArray.map((q) => {
      const result = {
        question: q.shortId,
      };

      // Add all students' scores for this question
      data.forEach((student, index) => {
        const response = student.responses.find(
          (r) => r.questionId === q.questionId
        );
        if (response) {
          const scoreMap = {
            Excellent: 5,
            Good: 4,
            Average: 3,
            Poor: 2,
            "Very Poor": 1,
          };
          result[`Student ${index + 1}`] =
            scoreMap[response.selectedOption] || 0;
        }
      });

      return result;
    });

    // Calculate top and bottom rated questions
    const sortedByScore = [...questionStatsArray].sort(
      (a, b) => b.averageScore - a.averageScore
    );
    const topQuestions = sortedByScore.slice(0, 3);
    const bottomQuestions = sortedByScore.slice(-3).reverse();

    // Set all aggregated data
    setAggregatedData({
      optionCounts: optionCountsArray,
      questionStats: questionStatsArray,
      responsesByStudent,
      radarData,
      topQuestions,
      bottomQuestions,
      totalResponses: Object.values(optionCounts).reduce((a, b) => a + b, 0),
      totalStudents: data.length,
    });
  };

  useEffect(() => {
    fetchStudentResponse();
  }, [feedback_id]);

  if (loading) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gray-900 text-white">
        <div className="text-center p-8">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-400 border-r-transparent align-middle"></div>
          <p className="mt-4 text-lg text-blue-300">
            Loading feedback results...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gray-900">
        <Card className="w-full max-w-md bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-red-400">Error Loading Data</CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300">
            <p>{error}</p>
            <button
              onClick={fetchStudentResponse}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!studentResponse || studentResponse.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <Card className="w-full max-w-md bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-gray-200">No Data Available</CardTitle>
          </CardHeader>
          <CardContent className="text-gray-300">
            <p>No feedback responses are available for this ID.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full bg-gray-900">
    <div className="p-6 max-w-7xl mx-auto bg-gray-900 min-h-screen text-gray-200">
      <Card className="mb-6 border-none shadow-lg bg-gray-800">
        <CardHeader className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white rounded-t-lg">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center">
            <div>
              <CardTitle className="text-2xl font-bold">
                Feedback Analysis Dashboard
              </CardTitle>
              <CardDescription className="text-blue-100 mt-2">
                Feedback ID: {feedback_id} • Collected on{" "}
                {new Date(studentResponse[0]?.submittedAt).toLocaleDateString()}
              </CardDescription>
            </div>
            <div className="mt-4 md:mt-0 px-4 py-2 bg-blue-900 bg-opacity-50 rounded-lg flex items-center shadow-inner">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2 text-blue-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              <span className="text-xl font-bold text-blue-100">
                {aggregatedData.totalStudents || 0}
              </span>
              <span className="ml-2 text-blue-200">Students Participated</span>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="shadow-md hover:shadow-lg transition-shadow duration-300 bg-gray-800 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-400">
                  Total Responses
                </p>
                <p className="text-3xl font-bold text-white">
                  {aggregatedData.totalResponses || 0}
                </p>
              </div>
              <div className="p-3 bg-blue-900 rounded-full">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-blue-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-shadow duration-300 bg-gray-800 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-400">
                  Excellent Ratings
                </p>
                <p className="text-3xl font-bold text-white">
                  {aggregatedData.optionCounts?.find(
                    (item) => item.option === "Excellent"
                  )?.count || 0}
                </p>
              </div>
              <div className="p-3 bg-green-900 rounded-full">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-green-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-shadow duration-300 bg-gray-800 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-400">
                  Average Rating
                </p>
                <p className="text-3xl font-bold text-white">
                  {aggregatedData.questionStats?.length > 0
                    ? (
                        aggregatedData.questionStats.reduce(
                          (sum, q) => sum + q.averageScore,
                          0
                        ) / aggregatedData.questionStats.length
                      ).toFixed(1)
                    : "0.0"}
                </p>
              </div>
              <div className="p-3 bg-yellow-900 rounded-full">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-yellow-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                  />
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md hover:shadow-lg transition-shadow duration-300 bg-gray-800 border-gray-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-400">Questions</p>
                <p className="text-3xl font-bold text-white">
                  {studentResponse[0]?.responses?.length || 0}
                </p>
              </div>
              <div className="p-3 bg-purple-900 rounded-full">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-purple-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 mb-4 max-w-md mx-auto bg-gray-800">
          <TabsTrigger
            value="overview"
            className="data-[state=active]:bg-blue-700 data-[state=active]:text-white text-white"
          >
            Overview
          </TabsTrigger>
          <TabsTrigger
            value="questions"
            className="data-[state=active]:bg-blue-700 data-[state=active]:text-white text-white"
          >
            Question Analysis
          </TabsTrigger>
          <TabsTrigger
            value="students"
            className="data-[state=active]:bg-blue-700 data-[state=active]:text-white text-white"
          >
            Student Comparison
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Response Distribution */}
            <Card className="shadow-md bg-gray-800 border-gray-700">
              <CardHeader className="border-b border-gray-700">
                <CardTitle className="text-gray-100">
                  Overall Response Distribution
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Breakdown of ratings across all questions
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={aggregatedData.optionCounts}
                        cx="50%"
                        cy="50%"
                        labelLine={true}
                        label={({ option, percentage }) =>
                          `${option}: ${percentage}%`
                        }
                        outerRadius={90}
                        innerRadius={40}
                        fill="#8884d8"
                        dataKey="count"
                        paddingAngle={2}
                      >
                        {aggregatedData.optionCounts?.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={RATING_COLORS[entry.option]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name, props) => [
                          <span className="text-white">{`${props.payload.option} : ${value} responses`}</span>,
                        ]}
                        contentStyle={{
                          backgroundColor: "#1f2937",
                          borderColor: "#374151",
                          color: "#e5e7eb",
                        }}
                      />
                      <Legend
                        formatter={(value, entry) => (
                          <span style={{ color: "#e5e7eb" }}>
                            {entry.payload.option}
                          </span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Top & Bottom Questions */}
            <Card className="shadow-md bg-gray-800 border-gray-700">
              <CardHeader className="border-b border-gray-700">
                <CardTitle className="text-gray-100">
                  Highest & Lowest Rated Questions
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Questions with the best and worst performance
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="font-medium text-green-400 mb-3">
                      Top Performing Questions
                    </h3>
                    {aggregatedData.topQuestions?.map((q, idx) => (
                      <div key={idx} className="flex items-center mb-3">
                        <div className="w-8 h-8 rounded-full bg-green-900 flex items-center justify-center mr-3 text-green-400">
                          {idx + 1}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium text-gray-300">
                              {q.shortId}
                            </span>
                            <span className="text-sm font-bold text-gray-200">
                              {q.averageScore.toFixed(1)}/5.0
                            </span>
                          </div>
                          <div className="w-full bg-gray-700 rounded-full h-2">
                            <div
                              className="bg-green-500 h-2 rounded-full"
                              style={{
                                width: `${(q.averageScore / 5) * 100}%`,
                              }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-gray-700 pt-4">
                    <h3 className="font-medium text-red-400 mb-3">
                      Lowest Performing Questions
                    </h3>
                    {aggregatedData.bottomQuestions?.map((q, idx) => (
                      <div key={idx} className="flex items-center mb-3">
                        <div className="w-8 h-8 rounded-full bg-red-900 flex items-center justify-center mr-3 text-red-400">
                          {idx + 1}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium text-gray-300">
                              {q.shortId}
                            </span>
                            <span className="text-sm font-bold text-gray-200">
                              {q.averageScore.toFixed(1)}/5.0
                            </span>
                          </div>
                          <div className="w-full bg-gray-700 rounded-full h-2">
                            <div
                              className="bg-red-500 h-2 rounded-full"
                              style={{
                                width: `${(q.averageScore / 5) * 100}%`,
                              }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Question Analysis Tab */}
        <TabsContent value="questions" className="space-y-6">
          <Card className="shadow-md bg-gray-800 border-gray-700">
            <CardHeader className="border-b border-gray-700">
              <CardTitle className="text-gray-100">
                Question Performance Breakdown
              </CardTitle>
              <CardDescription className="text-gray-400">
                Average rating for each question (scale: 1-5)
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={aggregatedData.questionStats}
                    margin={{ top: 5, right: 30, left: 20, bottom: 50 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      opacity={0.1}
                      stroke="#6b7280"
                    />
                    <XAxis
                      dataKey="shortId"
                      angle={-45}
                      textAnchor="end"
                      height={60}
                      tick={{ fill: "#d1d5db" }}
                    />
                    <YAxis domain={[0, 5]} tick={{ fill: "#d1d5db" }} />

                    <Tooltip
                      formatter={(value, name) => [
                        <span style={{ color: "white" }}>{`Average Rating ${value}`}</span>,
                      ]}
                      labelFormatter={(value) => `Question ${value}`}
                      cursor={{ fill: "rgba(255, 255, 255, 0.05)" }}
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        borderColor: "#374151",
                        color: "#e5e7eb",
                      }}
                    />
                    <Bar dataKey="averageScore" radius={[4, 4, 0, 0]}>
                      {aggregatedData.questionStats?.map((entry, index) => {
                        // Color bars based on score value
                        let color = "#8884d8";
                        if (entry.averageScore >= 4.5)
                          color = RATING_COLORS["Excellent"];
                        else if (entry.averageScore >= 3.5)
                          color = RATING_COLORS["Good"];
                        else if (entry.averageScore >= 2.5)
                          color = RATING_COLORS["Average"];
                        else color = RATING_COLORS["Poor"];

                        return <Cell key={`cell-${index}`} fill={color} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md bg-gray-800 border-gray-700">
            <CardHeader className="border-b border-gray-700">
              <CardTitle className="text-gray-100">
                Response Distribution by Question
              </CardTitle>
              <CardDescription className="text-gray-400">
                Breakdown of rating types for each question
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={aggregatedData.questionStats}
                    margin={{ top: 5, right: 30, left: 20, bottom: 50 }}
                    barSize={20}
                    layout="vertical"
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      opacity={0.1}
                      stroke="#6b7280"
                    />
                    <XAxis
                      type="number"
                      domain={[0, "dataMax"]}
                      tick={{ fill: "#d1d5db" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortId"
                      tick={{ fill: "#d1d5db" }}
                    />
                    <Tooltip
                      formatter={(value, name) => [value, name]}
                      labelFormatter={(value) => `Question ${value}`}
                      cursor={{ fill: "rgba(255, 255, 255, 0.05)" }}
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        borderColor: "#374151",
                        color: "#e5e7eb",
                      }}
                    />
                    <Legend
                      formatter={(value) => (
                        <span style={{ color: "#e5e7eb" }}>{value}</span>
                      )}
                    />
                    <Bar
                      dataKey="Excellent"
                      stackId="a"
                      fill={RATING_COLORS["Excellent"]}
                    />
                    <Bar
                      dataKey="Good"
                      stackId="a"
                      fill={RATING_COLORS["Good"]}
                    />
                    <Bar
                      dataKey="Average"
                      stackId="a"
                      fill={RATING_COLORS["Average"]}
                    />
                    <Bar
                      dataKey="Poor"
                      stackId="a"
                      fill={RATING_COLORS["Poor"]}
                    />
                    <Bar
                      dataKey="Very Poor"
                      stackId="a"
                      fill={RATING_COLORS["Very Poor"]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Student Comparison Tab */}
        <TabsContent value="students" className="space-y-6">
          <Card className="shadow-md bg-gray-800 border-gray-700">
            <CardHeader className="border-b border-gray-700">
              <CardTitle className="text-gray-100">
                Student Response Profiles
              </CardTitle>
              <CardDescription className="text-gray-400">
                Question ratings by student (scale: 1-5)
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart outerRadius={120} data={aggregatedData.radarData}>
                    <PolarGrid stroke="#4b5563" />
                    <PolarAngleAxis
                      dataKey="question"
                      tick={{ fill: "#d1d5db" }}
                    />
                    <PolarRadiusAxis
                      domain={[0, 5]}
                      tick={{ fill: "#d1d5db" }}
                    />
                    {Object.keys(aggregatedData.responsesByStudent || {}).map(
                      (student, index) => (
                        <Radar
                          key={student}
                          name={student}
                          dataKey={student}
                          stroke={`hsl(${index * 40}, 70%, 50%)`}
                          fill={`hsl(${index * 40}, 70%, 50%)`}
                          fillOpacity={0.3}
                        />
                      )
                    )}
                    <Legend
                      formatter={(value) => (
                        <span style={{ color: "#e5e7eb" }}>{value}</span>
                      )}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        borderColor: "#374151",
                        color: "#e5e7eb",
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.entries(aggregatedData.responsesByStudent || {}).map(
              ([student, avgScore], index) => (
                <Card
                  key={student}
                  className="shadow-md bg-gray-800 border-gray-700 hover:bg-gray-750 transition-colors duration-200"
                >
                  <CardHeader className="pb-2 border-b border-gray-700">
                    <CardTitle className="text-lg text-gray-100">
                      {student}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="flex items-center">
                      <div
                        className="w-16 h-16 rounded-full flex items-center justify-center mr-4 text-white font-bold text-lg shadow-lg"
                        style={{
                          backgroundColor:
                            avgScore >= 4.5
                              ? RATING_COLORS["Excellent"]
                              : avgScore >= 3.5
                              ? RATING_COLORS["Good"]
                              : avgScore >= 2.5
                              ? RATING_COLORS["Average"]
                              : RATING_COLORS["Poor"],
                        }}
                      >
                        {avgScore}
                      </div>
                      <div>
                        <p className="text-sm text-gray-300">Average Rating</p>
                        <p className="text-sm mt-1 text-amber-500">
                          {avgScore >= 4.5
                            ? "Excellent"
                            : avgScore >= 3.5
                            ? "Good"
                            : avgScore >= 2.5
                            ? "Average"
                            : "Poor"}
                        </p>
                        <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                          <div
                            className="h-2 rounded-full"
                            style={{
                              width: `${(parseFloat(avgScore) / 5) * 100}%`,
                              backgroundColor:
                                avgScore >= 4.5
                                  ? RATING_COLORS["Excellent"]
                                  : avgScore >= 3.5
                                  ? RATING_COLORS["Good"]
                                  : avgScore >= 2.5
                                  ? RATING_COLORS["Average"]
                                  : RATING_COLORS["Poor"],
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
    </div>
  );
}
