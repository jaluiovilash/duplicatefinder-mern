import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Save,
  RefreshCw,
  FileDown,
  AlertCircle,
  Send,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { API_ENDPOINTS } from "@/config/api";
import { getToken } from "@/utils/auth";
import { ExportDropdown } from "@/components/ExportDropdown";

interface FileOption {
  id: string;
  filename: string;
  processedAt: string;
  recordCount: number;
}

interface Record {
  _id: string;
  name: string;
  altName?: string;
  dob?: string;
  misId?: string;
  applicationNo?: string;
  phone1?: string;
  phone2?: string;
  email?: string;
  aadhar?: string;
  quota?: string;
  currentStatus?: string;
  program?: string;
  academicFees?: number;
  hostelFees?: number;
  transportFees?: number;
  photo?: string;
  signature?: string;
  remarks?: string;
  group?: string;
  potentialDuplicate: boolean;
  duplicateGroupId?: string;
  duplicateConditions?: string[];
  notes?: string;
}

export default function MarkDuplication() {
  const [files, setFiles] = useState<FileOption[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string>("");
  const [records, setRecords] = useState<Record[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editedRecords, setEditedRecords] = useState<
    Map<string, Partial<Record>>
  >(new Map());
  const [sortConfig, setSortConfig] = useState<{
    key: keyof Record;
    direction: "asc" | "desc";
  } | null>(null);
  const [selectedRecords, setSelectedRecords] = useState<Set<string>>(
    new Set()
  );

  useEffect(() => {
    fetchFiles();
  }, []);

  useEffect(() => {
    if (selectedFileId) {
      fetchRecords(selectedFileId, page);
    }
  }, [selectedFileId, page]);

  // Autosave effect with 2s debounce
  useEffect(() => {
    if (editedRecords.size === 0) return;

    const timer = setTimeout(() => {
      handleAutoSave();
    }, 2000);

    return () => clearTimeout(timer);
  }, [editedRecords]);

  const fetchFiles = async () => {
    try {
      const token = getToken();
      const response = await fetch(API_ENDPOINTS.files, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();

      if (result.success && result.data.length > 0) {
        setFiles(result.data);
        setSelectedFileId(result.data[0].id);
      }
    } catch (error) {
      console.error("Error fetching files:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load files",
      });
    }
  };

  const fetchRecords = async (fileId: string, pageNum: number) => {
    try {
      setLoading(true);
      const token = getToken();
      const response = await fetch(
        `${API_ENDPOINTS.fileRecords(fileId)}?page=${pageNum}&limit=200`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const result = await response.json();

      if (result.success) {
        setRecords(result.data.records);
        setTotalPages(result.data.pagination.totalPages);
      }
    } catch (error) {
      console.error("Error fetching records:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load records",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFieldEdit = (
    recordId: string,
    field: keyof Record,
    value: any
  ) => {
    const newEditedRecords = new Map(editedRecords);
    const existing = newEditedRecords.get(recordId) || {};
    newEditedRecords.set(recordId, { ...existing, [field]: value });
    setEditedRecords(newEditedRecords);
    setUnsavedChanges(true);

    // Update local state immediately
    setRecords((prev) =>
      prev.map((r) => (r._id === recordId ? { ...r, [field]: value } : r))
    );
  };

  const handleAutoSave = async () => {
    if (editedRecords.size === 0) return;

    try {
      setSaving(true);
      const token = getToken();

      const updates = Array.from(editedRecords.entries()).map(
        ([recordId, changes]) => ({
          recordId,
          ...changes,
        })
      );

      const response = await fetch(API_ENDPOINTS.saveRecords(selectedFileId), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ updates }),
      });

      const result = await response.json();

      if (result.success) {
        setEditedRecords(new Map());
        setUnsavedChanges(false);
        toast({
          title: "Saved",
          description: `${updates.length} record(s) updated`,
        });
      }
    } catch (error) {
      console.error("Autosave failed:", error);
      toast({
        variant: "destructive",
        title: "Autosave Failed",
        description: "Changes not saved. Please use manual save.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleManualSave = async () => {
    await handleAutoSave();
  };

  const handleSendToPartner = async () => {
    if (!selectedFileId) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No file selected",
      });
      return;
    }

    setIsSending(true);
    try {
      const token = getToken();
      const response = await fetch(
        API_ENDPOINTS.sendToPartner(selectedFileId),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const result = await response.json();

      if (result.success) {
        toast({
          title: "Data Sent",
          description: result.message || "Data sent to partner successfully",
        });
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error("Send error:", error);
      toast({
        variant: "destructive",
        title: "Send Failed",
        description: "Could not send data to partner",
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleRerunGrouping = async () => {
    try {
      setLoading(true);
      const token = getToken();
      const response = await fetch(
        `${API_ENDPOINTS.files}/${selectedFileId}/records/sort-and-flag`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const result = await response.json();
      if (result.success) {
        toast({
          title: "Grouping Complete",
          description: "Duplicates have been re-grouped",
        });
        fetchRecords(selectedFileId, page);
      }
    } catch (error) {
      console.error("Error re-grouping:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to re-run grouping",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key: keyof Record) => {
    let direction: "asc" | "desc" = "asc";
    if (
      sortConfig &&
      sortConfig.key === key &&
      sortConfig.direction === "asc"
    ) {
      direction = "desc";
    }
    setSortConfig({ key, direction });

    const sorted = [...records].sort((a, b) => {
      const aVal = a[key] ?? "";
      const bVal = b[key] ?? "";

      if (aVal < bVal) return direction === "asc" ? -1 : 1;
      if (aVal > bVal) return direction === "asc" ? 1 : -1;
      return 0;
    });

    setRecords(sorted);
  };

  const handleSelectRecord = (recordId: string) => {
    const newSelected = new Set(selectedRecords);
    if (newSelected.has(recordId)) {
      newSelected.delete(recordId);
    } else {
      newSelected.add(recordId);
    }
    setSelectedRecords(newSelected);
  };

  const handleDeleteSelected = async () => {
    if (selectedRecords.size === 0) return;

    try {
      const token = getToken();
      const updates = Array.from(selectedRecords).map((id) => ({
        recordId: id,
        deleted: true,
      }));

      await fetch(API_ENDPOINTS.saveRecords(selectedFileId), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ updates }),
      });

      toast({
        title: "Deleted",
        description: `${selectedRecords.size} record(s) deleted`,
      });

      setSelectedRecords(new Set());
      fetchRecords(selectedFileId, page);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Delete Failed",
        description: "Could not delete records",
      });
    }
  };

  const handleExport = async (format: "pdf" | "xlsx") => {
    try {
      const token = getToken();
      const response = await fetch(API_ENDPOINTS.exportFile(selectedFileId), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ format }),
      });

      const result = await response.json();
      toast({
        title: "Export Started",
        description: `Exporting to ${format.toUpperCase()}...`,
      });
    } catch (error) {
      console.error("Export error:", error);
      toast({
        variant: "destructive",
        title: "Export Failed",
        description: "Could not export file",
      });
    }
  };

  const SortableHeader = ({
    column,
    label,
  }: {
    column: keyof Record;
    label: string;
  }) => (
    <th
      className="px-4 py-3 text-left text-sm font-medium cursor-pointer hover:bg-muted/50"
      onClick={() => handleSort(column)}
    >
      <div className="flex items-center gap-1">
        {label}
        {sortConfig?.key === column && (
          <span>{sortConfig.direction === "asc" ? "↑" : "↓"}</span>
        )}
      </div>
    </th>
  );

  const selectedFile = files.find((f) => f.id === selectedFileId);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Mark Duplication
          </h1>
          <p className="text-muted-foreground">
            Review and edit duplicate records
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedFileId} onValueChange={setSelectedFileId}>
            <SelectTrigger className="w-[300px]">
              <SelectValue placeholder="Select file" />
            </SelectTrigger>
            <SelectContent>
              {files.map((file) => (
                <SelectItem key={file.id} value={file.id}>
                  {file.filename} -{" "}
                  {new Date(file.processedAt).toLocaleDateString()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            onClick={handleRerunGrouping}
            variant="outline"
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Re-group
          </Button>

          <Button
            onClick={handleSendToPartner}
            disabled={isSending || !selectedFileId}
            variant="outline"
          >
            <Send
              className={`h-4 w-4 mr-2 ${isSending ? "animate-pulse" : ""}`}
            />
            Send to Partner
          </Button>

          <ExportDropdown fileId={selectedFileId} variant="outline" />
        </div>
      </div>

      {unsavedChanges && (
        <Card className="border-warning bg-warning/10">
          <CardContent className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-warning" />
              <span className="text-sm font-medium">
                You have unsaved changes
              </span>
            </div>
            <Button onClick={handleManualSave} size="sm" disabled={saving}>
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Now
            </Button>
          </CardContent>
        </Card>
      )}

      {selectedRecords.size > 0 && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="flex items-center justify-between py-3">
            <span className="text-sm font-medium">
              {selectedRecords.size} record(s) selected
            </span>
            <Button
              onClick={handleDeleteSelected}
              size="sm"
              variant="destructive"
            >
              Delete Selected
            </Button>
          </CardContent>
        </Card>
      )}
{/* 
      {selectedFile && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {selectedFile.filename} - {selectedFile.recordCount} records
            </CardTitle>
          </CardHeader>
        </Card>
      )} */}

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto max-h-[600px]">
              <table className="w-full border-collapse">
                <thead className="sticky top-0 bg-muted border-b z-10">
                  <tr>
                    <th className="px-2 py-3 text-left text-sm font-medium">
                      Select
                    </th>
                    <SortableHeader column="misId" label="MIS ID" />
                    <SortableHeader column="name" label="Name" />
                    <SortableHeader column="dob" label="DOB" />
                    <SortableHeader column="phone1" label="Phone 1" />
                    <SortableHeader column="phone2" label="Phone 2" />
                    <SortableHeader column="aadhar" label="Aadhar" />
                    <SortableHeader column="email" label="Email" />
                    <SortableHeader column="quota" label="Quota" />
                    <SortableHeader column="currentStatus" label="Status" />
                    <SortableHeader column="program" label="Program" />
                    <SortableHeader
                      column="academicFees"
                      label="Academic Fees"
                    />
                    <SortableHeader column="hostelFees" label="Hostel Fees" />
                    <SortableHeader
                      column="transportFees"
                      label="Transport Fees"
                    />
                    <th className="px-4 py-3 text-left text-sm font-medium">
                      Photo
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium">
                      Signature
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium">
                      Action
                    </th>
                    <SortableHeader column="remarks" label="Remarks" />
                    <SortableHeader column="group" label="Group" />
                  </tr>
                </thead>
                <tbody>
                  {records.map((record, idx) => (
                    <tr
                      key={record._id}
                      className={`border-b hover:bg-muted/50 transition-colors ${
                        record.potentialDuplicate
                          ? "bg-white dark:bg-amber-950/20"
                          : idx % 2 === 0
                          ? "bg-background"
                          : "bg-muted/20"
                      } ${
                        selectedRecords.has(record._id)
                          ? "ring-2 ring-primary"
                          : ""
                      }`}
                    >
                      <td className="px-2 py-2">
                        <Checkbox
                          checked={selectedRecords.has(record._id)}
                          onCheckedChange={() => handleSelectRecord(record._id)}
                        />
                      </td>
                      <td className="px-2 py-2 text-sm">
                        {record.misId || record.applicationNo || "-"}
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={record.name}
                          onChange={(e) =>
                            handleFieldEdit(record._id, "name", e.target.value)
                          }
                          className="min-w-[150px] h-8 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          type="date"
                          value={
                            record.dob
                              ? new Date(record.dob).toISOString().split("T")[0]
                              : ""
                          }
                          onChange={(e) =>
                            handleFieldEdit(record._id, "dob", e.target.value)
                          }
                          className="min-w-[130px] h-8 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={record.phone1 || ""}
                          onChange={(e) =>
                            handleFieldEdit(
                              record._id,
                              "phone1",
                              e.target.value
                            )
                          }
                          className="min-w-[110px] h-8 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={record.phone2 || ""}
                          onChange={(e) =>
                            handleFieldEdit(
                              record._id,
                              "phone2",
                              e.target.value
                            )
                          }
                          className="min-w-[110px] h-8 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={record.aadhar || ""}
                          onChange={(e) =>
                            handleFieldEdit(
                              record._id,
                              "aadhar",
                              e.target.value
                            )
                          }
                          className="min-w-[120px] h-8 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={record.email || ""}
                          onChange={(e) =>
                            handleFieldEdit(record._id, "email", e.target.value)
                          }
                          className="min-w-[180px] h-8 text-sm"
                        />
                      </td>
                      <td className="px-2 py-2 text-sm">
                        {record.quota || "-"}
                      </td>
                      <td className="px-2 py-2 text-sm">
                        {record.currentStatus || "-"}
                      </td>
                      <td className="px-2 py-2 text-sm min-w-[360px]">
                        {record.program || "-"}
                      </td>
                      <td className="px-2 py-2 text-sm text-right">
                        {record.academicFees || 0}
                      </td>
                      <td className="px-2 py-2 text-sm text-right">
                        {record.hostelFees || 0}
                      </td>
                      <td className="px-2 py-2 text-sm text-right">
                        {record.transportFees || 0}
                      </td>
                      <td className="px-2 py-2 text-sm">
                        {record.photo ? "✓" : "-"}
                      </td>
                      <td className="px-2 py-2 text-sm">
                        {record.signature ? "✓" : "-"}
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSelectRecord(record._id)}
                            className="h-7 px-2 text-xs"
                          >
                            Edit
                          </Button>
                        </div>
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={record.remarks || ""}
                          onChange={(e) =>
                            handleFieldEdit(
                              record._id,
                              "remarks",
                              e.target.value
                            )
                          }
                          className="min-w-[150px] h-8 text-sm"
                          placeholder="Remarks..."
                        />
                      </td>
                      <td className="px-2 py-2 text-sm">
                        {record.group || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <span className="flex items-center px-4">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
