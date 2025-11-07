import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Users, AlertTriangle, TrendingUp } from "lucide-react";
import { API_ENDPOINTS } from "@/config/api";
import { getToken } from "@/utils/auth";
import { ExportDropdown } from "@/components/ExportDropdown";

interface HomeSummary {
  user: {
    name: string;
    email: string;
    totalFilesProcessed: number;
    totalRecords: number;
    cleanRecords: number;
    duplicatesFound: number;
    overallProcessed: number;
  };
  recentFiles: Array<{
    id: string;
    filename: string;
    recordCount: number;
    duplicatesFound: number;
    cleanRecords: number;
    processedAt: string;
  }>;
  totalStats: {
    filesCount: number;
    totalRecordsProcessed: number;
    totalDuplicates: number;
    totalClean: number;
  };
}

export default function Home() {
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHomeSummary();
  }, []);

  const fetchHomeSummary = async () => {
    try {
      const token = getToken();
      const response = await fetch(API_ENDPOINTS.homeSummary, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setSummary(data.data);
      }
    } catch (error) {
      console.error("Error fetching home summary:", error);
    } finally {
      setLoading(false);
    }
  };

  const statsData = [
    {
      title: "Total Files Processed",
      value: summary?.user.totalFilesProcessed || 0,
      icon: FileText,
      color: "text-info",
    },
    {
      title: "Total Records Processed",
      value: summary?.user.totalRecords || 0,
      icon: TrendingUp,
      color: "text-primary",
    },
    {
      title: "Duplicates Found",
      value: summary?.user.duplicatesFound || 0,
      icon: AlertTriangle,
      color: "text-warning",
    },
    {
      title: "Clean Records",
      value: summary?.user.cleanRecords || 0,
      icon: Users,
      color: "text-success",
    },
  ];

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Welcome Back!</h1>
          <p className="mt-2 text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Welcome Back, {summary?.user.name}!
          </h1>
          <p className="mt-2 text-muted-foreground">
            Here's an overview of your duplicate detection system
          </p>
        </div>
        {summary?.recentFiles.length > 0 && (
          <ExportDropdown fileId={summary.recentFiles[0].id} />
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {statsData.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.title}
              className="transition-all hover:shadow-lg hover:-translate-y-1"
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <Icon className={cn("h-5 w-5", stat.color)} />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">
                  {stat.value.toLocaleString()}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Overall Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Files</span>
              <span className="font-semibold text-foreground">
                {summary?.totalStats.filesCount || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Records</span>
              <span className="font-semibold text-foreground">
                {summary?.totalStats.totalRecordsProcessed.toLocaleString() || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Duplicates</span>
              <span className="font-semibold text-foreground">
                {summary?.totalStats.totalDuplicates.toLocaleString() || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Clean Records</span>
              <span className="font-semibold text-foreground">
                {summary?.totalStats.totalClean.toLocaleString() || 0}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Files</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {summary?.recentFiles.length === 0 ? (
              <p className="text-sm text-muted-foreground">No files processed yet</p>
            ) : (
              summary?.recentFiles.slice(0, 3).map((file) => (
                <div key={file.id} className="flex items-start gap-3">
                  <div className="h-2 w-2 mt-2 rounded-full bg-success" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{file.filename}</p>
                    <p className="text-xs text-muted-foreground">
                      {file.duplicatesFound} duplicates found • 
                      {new Date(file.processedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function cn(...classes: string[]) {
  return classes.filter(Boolean).join(" ");
}
