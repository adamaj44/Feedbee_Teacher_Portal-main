"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { ChevronsUpDown, Check } from "lucide-react";

export function ComboboxDemo({ teacher_id, semester, setSemester }) {
  const [semesters, setSemesters] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    async function fetchSemesters() {
      try {
        const response = await axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/semesterofteacher/${teacher_id}`);
        console.log("Semester response:", response.data);
        const fetchedSemesters = response.data.semesters.map((s) => ({
          value: `semester ${s.semester_no}`,
          label: `Semester ${s.semester_no}`,
        }));
        setSemesters(fetchedSemesters);
      } catch (error) {
        console.log(error.message);
      }
    }

    fetchSemesters();
  }, [teacher_id]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[200px] justify-between text-black"
        >
          {semester || "Select Semester..."}
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandInput placeholder="Search semester..." />
          <CommandList>
            <CommandEmpty>No semester found.</CommandEmpty>
            <CommandGroup>
              {semesters.map((s) => (
                <CommandItem
                  key={s.value}
                  value={s.value}
                  onSelect={() => {
                    setSemester(s.value);
                    setOpen(false);
                  }}
                >
                  {s.label}
                  <Check className={`ml-auto ${semester === s.value ? "opacity-100" : "opacity-0"}`} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
