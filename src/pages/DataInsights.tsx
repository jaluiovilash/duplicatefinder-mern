import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  FileDown,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  FileText,
  Loader2,
  Database,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";
import { toast } from "@/hooks/use-toast";
import { API_ENDPOINTS } from "@/config/api";
import { getToken } from "@/utils/auth";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--destructive))",
  "hsl(var(--warning))",
  "hsl(var(--success))",
  "hsl(var(--info))",
];

interface InsightsData {
  totalProcessed: number;
  totalDuplicates: number;
  totalClean: number;
  healthScore: number;
  duplicatePatterns: Array<{ type: string; count: number }>;
  yearlyComparison: Array<{
    year: number;
    total: number;
    duplicates: number;
    clean: number;
    files: number;
  }>;
  totalFiles: number;
  averageDuplicateRate: number;
  monthlyTrend?: Array<{
    month: number;
    total: number;
    duplicates: number;
    clean: number;
  }>;
}

export default function DataInsights() {
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedYear1, setSelectedYear1] = useState<string>("");
  const [selectedYear2, setSelectedYear2] = useState<string>("");

  useEffect(() => {
    fetchInsights();
  }, []);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const token = getToken();

      if (!token) {
        throw new Error("Not authenticated");
      }

      const response = await fetch(API_ENDPOINTS.insights, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch insights");
      }

      const result = await response.json();
      if (result.success) {
        setInsights(result.data);

        // Set default years for comparison
        if (result.data.yearlyComparison.length > 0) {
          const years = result.data.yearlyComparison.map((y: any) =>
            String(y.year)
          );
          setSelectedYear1(years[years.length - 1] || "");
          setSelectedYear2(years[years.length - 2] || years[0] || "");
        }
      }
    } catch (error) {
      console.error("Error fetching insights:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load insights data",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = () => {
    toast({
      title: "Exporting Report",
      description: "Your data insights report will be downloaded shortly.",
    });
    // Simulate export
    setTimeout(() => {
      toast({
        title: "Report Downloaded",
        description: "data-insights-report.pdf",
      });
    }, 2000);
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Loading insights...</p>
        </div>
      </div>
    );
  }

  if (!insights) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <Database className="mx-auto h-12 w-12 text-muted-foreground" />
          <p className="mt-4 text-muted-foreground">No data available</p>
        </div>
      </div>
    );
  }

  const year1Data = insights.yearlyComparison.find(
    (d) => String(d.year) === selectedYear1
  );
  const year2Data = insights.yearlyComparison.find(
    (d) => String(d.year) === selectedYear2
  );
  const availableYears = insights.yearlyComparison.map((y) => String(y.year));

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthlyChartData =
    insights.monthlyTrend?.map((m) => ({
      month: monthNames[m.month - 1],
      ...m,
    })) || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Data Insights</h1>
          <p className="text-muted-foreground">
            Advanced analysis and health metrics from MongoDB
          </p>
        </div>
        <Button onClick={handleExportReport} className="gap-2">
          <FileDown className="h-4 w-4" />
          Export Report
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Files Processed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">
              {insights.totalFiles}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              CSV files analyzed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">
              {insights.totalProcessed.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Records processed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Duplicates Found
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-warning">
              {insights.totalDuplicates.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {insights.averageDuplicateRate}% duplicate rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Clean Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-success">
              {insights.totalClean.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Unique entries</p>
          </CardContent>
        </Card>
      </div>

      {/* Data Health Score */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-success">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-success" />
              Data Health Score
            </CardTitle>
            <CardDescription>Overall data quality assessment</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-5xl font-bold text-success mb-2">
                  {insights.healthScore}%
                </div>
                <p className="text-sm text-muted-foreground">
                  Clean & Valid Data
                </p>
              </div>
              <Progress value={insights.healthScore} className="h-3" />
              <div className="flex justify-between text-sm">
                <span className="text-success font-medium">
                  {insights.healthScore >= 95
                    ? "Excellent"
                    : insights.healthScore >= 85
                    ? "Good"
                    : "Needs Improvement"}
                </span>
                <span className="text-muted-foreground">
                  Last updated: Today
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-warning">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Duplicate Risk
            </CardTitle>
            <CardDescription>
              Potential duplicate entries detected
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-5xl font-bold text-warning mb-2">
                  {(100 - insights.healthScore).toFixed(1)}%
                </div>
                <p className="text-sm text-muted-foreground">
                  Requires Attention
                </p>
              </div>
              <Progress value={100 - insights.healthScore} className="h-3" />
              <div className="flex justify-between text-sm">
                <span className="text-warning font-medium">
                  {insights.healthScore >= 95
                    ? "Low Risk"
                    : insights.healthScore >= 85
                    ? "Medium Risk"
                    : "High Risk"}
                </span>
                <span className="text-muted-foreground">
                  Based on all uploads
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Duplicate Patterns */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Top Duplicate Patterns
          </CardTitle>
          <CardDescription>
            Most common duplicate detection fields from MongoDB
          </CardDescription>
        </CardHeader>
        <CardContent>
          {insights.duplicatePatterns.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No duplicate patterns found yet
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                {insights.duplicatePatterns
                  .slice(0, 5)
                  .map((pattern, index) => {
                    const total = insights.duplicatePatterns.reduce(
                      (sum, p) => sum + p.count,
                      0
                    );
                    const percentage =
                      total > 0 ? Math.round((pattern.count / total) * 100) : 0;

                    return (
                      <div key={pattern.type} className="space-y-2">
                        <div className="flex justify-between">
                          <span className="font-medium">{pattern.type}</span>
                          <span className="text-sm text-muted-foreground">
                            {pattern.count} cases
                          </span>
                        </div>
                        <Progress value={percentage} className="h-2" />
                      </div>
                    );
                  })}
              </div>

              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={insights.duplicatePatterns.slice(0, 5)}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ type, count }) => `${type}: ${count}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {insights.duplicatePatterns
                      .slice(0, 5)
                      .map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monthly Trend */}
      {monthlyChartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Monthly Processing Trend
            </CardTitle>
            <CardDescription>
              Records processed and duplicates found this year
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="hsl(var(--primary))"
                  name="Total Records"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="duplicates"
                  stroke="hsl(var(--warning))"
                  name="Duplicates"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="clean"
                  stroke="hsl(var(--success))"
                  name="Clean Records"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Year-wise Comparison */}
      {availableYears.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Year-wise Comparison</CardTitle>
            <CardDescription>
              Compare duplicate trends across different years
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex gap-4">
              <Select value={selectedYear1} onValueChange={setSelectedYear1}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select year 1" />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <span className="flex items-center text-muted-foreground">
                vs
              </span>

              <Select value={selectedYear2} onValueChange={setSelectedYear2}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select year 2" />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{selectedYear1}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Files Processed
                    </span>
                    <span className="font-bold">{year1Data?.files || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Entries</span>
                    <span className="font-bold">{year1Data?.total || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Duplicates</span>
                    <span className="font-bold text-warning">
                      {year1Data?.duplicates || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Duplicate Rate
                    </span>
                    <span className="font-bold">
                      {year1Data?.total
                        ? (
                            (year1Data.duplicates / year1Data.total) *
                            100
                          ).toFixed(1)
                        : 0}
                      %
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{selectedYear2}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Files Processed
                    </span>
                    <span className="font-bold">{year2Data?.files || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Entries</span>
                    <span className="font-bold">{year2Data?.total || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Duplicates</span>
                    <span className="font-bold text-warning">
                      {year2Data?.duplicates || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Duplicate Rate
                    </span>
                    <span className="font-bold">
                      {year2Data?.total
                        ? (
                            (year2Data.duplicates / year2Data.total) *
                            100
                          ).toFixed(1)
                        : 0}
                      %
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {year1Data && year2Data && (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={[year1Data, year2Data]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="duplicates"
                    fill="hsl(var(--warning))"
                    name="Duplicates"
                  />
                  <Bar
                    dataKey="clean"
                    fill="hsl(var(--success))"
                    name="Clean Records"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
