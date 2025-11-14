"use client";
import { UserButton } from "@clerk/nextjs";
import { useUser } from "@clerk/nextjs";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import axios from "axios";

export default function Navbar() {
  const { signOut } = useAuth();
  const [fullname, setFullname] = useState("");
  const [isValid, setIsValid] = useState(false);
  const [teacher_id,setTeacher_id] = useState("");
  const { user } = useUser();

  useEffect(() => {
    async function isValidTeacher() {
      const email = user?.emailAddresses[0]?.emailAddress;
      if (!email) return;
      try {
        const response = await axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/getTeacher/${email}`);
        console.log("teacher response : ",response.data);
        if (response.data.isValid.length > 0) {
          setTeacher_id(response.data.isValid[0]._id);
          setIsValid(true);
        } else {
          await signOut();
        }
      } catch (error) {
        console.error(error.message);
      }
    }

    if (user) {
      setFullname(user.fullName);
      isValidTeacher();
    }
  }, [user, signOut]);

  if (!isValid) {
    return null; // Don't render anything if not valid
  }

  return (
    <nav className="bg-zinc-900">
      <div className="mx-auto max-w-7xl px-2 sm:px-6 lg:px-8">
        <div className="relative flex h-16 items-center justify-between">
          <div className="absolute inset-y-0 left-0 flex items-center sm:hidden">
            <button
              type="button"
              className="relative inline-flex items-center justify-center rounded-md p-2 text-gray-400 hover:bg-gray-700 hover:text-white focus:ring-2 focus:ring-white focus:outline-none focus:ring-inset"
              aria-controls="mobile-menu"
              aria-expanded="false"
            >
              <span className="sr-only">Open main menu</span>
              <svg
                className="block size-6"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
              <svg
                className="hidden size-6"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex flex-1 items-center justify-center sm:items-stretch sm:justify-start">
            <div className="hidden sm:ml-6 sm:block">
              <div className="flex space-x-4 items-center">
                <h1 className="text-xl font-bold text-fuchsia-600 mx-[20px]">Feedbee</h1>
                <a
                  href="/"
                  className="rounded-md bg-green-900 px-3 py-2 text-sm font-medium text-white"
                  aria-current="page"
                >
                  Dashboard
                </a>
                <a
                  href={`/profile/${teacher_id}`}
                  className="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
                >
                  Profile
                </a>
                <a
                  href={`/feedback/${teacher_id}`}
                  className="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
                >
                  Add Feedback
                </a>
                <a
                  href="/comments"
                  className="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
                >
                  Comments
                </a>
                <a
                  href={`/reports/${teacher_id}`}
                  className="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
                >
                  Reports
                </a>
              </div>
            </div>
          </div>

          <div className="absolute inset-y-0 right-0 flex items-center pr-2 sm:static sm:inset-auto sm:ml-6 sm:pr-0 gap-3">
            <UserButton />
            <h1 className="text-white">{fullname}</h1>
          </div>
        </div>
      </div>

      <div className="sm:hidden" id="mobile-menu">
        <div className="space-y-1 px-2 pt-2 pb-3">
          <a
            href="#"
            className="block rounded-md bg-gray-900 px-3 py-2 text-base font-medium text-white"
            aria-current="page"
          >
            Dashboard
          </a>
          <a
            href="#"
            className="block rounded-md px-3 py-2 text-base font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
          >
            Add Feedback
          </a>
          <a
            href="#"
            className="block rounded-md px-3 py-2 text-base font-medium text-gray-300 hover:bg-gray-700 hover:text-white"
          >
            Comments
          </a>
        </div>
      </div>
    </nav>
  );
}
