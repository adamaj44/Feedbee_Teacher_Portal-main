"use client";
import { RectangularChart } from "../../utility/barchart";
import { RoundChart } from "../../utility/piechart";
import { LineComponent } from "../../utility/linechart";
import ChatUI from "../../utility/message";
import { useUser } from "@clerk/nextjs";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import axios from "axios";

export default function Home() {
  const { signOut } = useAuth();
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [teacher_id,setTeacher_id] = useState("");
  useEffect(() => {
    async function validateTeacher() {
      const email = user?.emailAddresses[0]?.emailAddress;
      if (!email) {
        setLoading(false);
        return;
      }
      try {
        const response = await axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/getTeacher/${email}`);
        console.log("response : ",response.data);
        if (response.data.isValid.length > 0) {
          setTeacher_id(response.data.isValid[0]._id);
          setIsValid(true);
        } else {
          setShowPopup(true); // Show popup if user is invalid
        }
      } catch (error) {
        console.error(error.message);
      }
      setLoading(false);
    }

    if (user) {
      validateTeacher();
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleClosePopup = async () => {
    setShowPopup(false);
    await signOut(); // Sign out the user when closing the popup
  };

  if (loading) {
    return (
      <div className="w-full h-screen bg-zinc-900 flex justify-center items-center">
        <div className="flex flex-row items-center gap-3.5 animate-pulse">
          <div className="flex flex-col items-center gap-3.5">
            <div className="flex flex-row items-center gap-3.5">
              <div className="w-[400px] h-[300px] bg-gray-800 rounded-md"></div>
              <div className="w-[400px] h-[300px] bg-gray-800 rounded-md"></div>
            </div>
            <div className="w-[812px] h-[300px] bg-gray-800 rounded-md"></div>
          </div>
          <div className="w-[400px] h-[615px] bg-gray-800 rounded-md"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      {showPopup && (
        <div className="fixed inset-0 flex justify-center items-center bg-black bg-opacity-50">
          <div className="bg-white p-6 rounded-md shadow-lg text-center">
            <h2 className="text-xl font-semibold text-red-600">Invalid User</h2>
            <p className="text-gray-700 mt-2">You are not authorized to access this page.</p>
            <button
              onClick={handleClosePopup}
              className="mt-4 px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {isValid && (
        <div className="w-full h-screen bg-zinc-900 flex justify-center items-center">
          <div className="flex flex-row items-center gap-3.5">
            <div className="flex flex-col items-center gap-3.5">
              <div className="flex flex-row items-center gap-3.5">
                <div className="w-[400px] h-[300px] bg-zinc-950 rounded-md overflow-x-scroll">
                  <LineComponent />
                </div>
                <div className="w-[400px] h-[300px] rounded-md">
                  <ChatUI teacher_id={teacher_id}/>
                </div>
              </div>
              <div className="w-[812px] h-[300px] rounded-md flex justify-center items-center bg-slate-900">
                <RectangularChart />
              </div>
            </div>
            <div className="w-[400px] h-[615px] rounded-md flex justify-around items-center">
              <RoundChart teacher_id={teacher_id} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
