import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { FileDown } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { API_ENDPOINTS } from "@/config/api";
import { getToken } from "@/utils/auth";

interface ExportDropdownProps {
  fileId?: string;
  variant?: "default" | "outline";
}

export function ExportDropdown({ fileId, variant = "default" }: ExportDropdownProps) {
  const handleExport = async (format: "pdf" | "xlsx") => {
    if (!fileId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No file selected for export",
      });
      return;
    }

    try {
      const token = getToken();
      const response = await fetch(API_ENDPOINTS.exportFile(fileId), {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ format }),
      });

      const result = await response.json();
      
      if (result.success) {
        toast({
          title: "Export Started",
          description: `Exporting to ${format.toUpperCase()}... (Phase 3 implementation)`,
        });
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error("Export error:", error);
      toast({
        variant: "destructive",
        title: "Export Failed",
        description: "Could not export file",
      });
    }
  };

  return (
    <Select onValueChange={(value) => handleExport(value as "pdf" | "xlsx")}>
      <SelectTrigger className="w-[160px]">
        <div className="flex items-center gap-2">
          <FileDown className="h-4 w-4" />
          Export
        </div>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="pdf">Export as PDF</SelectItem>
        <SelectItem value="xlsx">Export as Excel</SelectItem>
      </SelectContent>
    </Select>
  );
}
