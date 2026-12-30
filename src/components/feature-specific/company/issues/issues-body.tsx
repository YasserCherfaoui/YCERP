import { RootState } from "@/app/store";
import { liquidGlass } from "@/components/feature-specific/crm/crm-theme";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { IssueResponse } from "@/models/responses/issue-response.model";
import { getIssues } from "@/services/issue-service";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { FiMessageCircle, FiTrash2 } from "react-icons/fi";
import { useSelector } from "react-redux";
import IssuesReplyDialog from "./issues-reply-dialog";
import IssuesTable from "./issues-table";

export default function IssuesBody({
  appearance = "legacy",
}: {
  appearance?: "legacy" | "desk";
}) {
  // Support both company and moderator routes
  const companyFromCompanyState = useSelector((state: RootState) => state.company.company);
  const companyFromUserState = useSelector((state: RootState) => state.user.company);
  const company = companyFromCompanyState || companyFromUserState;
  
  const { data } = useQuery({
    queryKey: ["issues", company?.ID],
    queryFn: () => getIssues(company?.ID),
    enabled: !!company,
  });
  const [tab, setTab] = useState("unsolved");
  // Dialog state placeholders
  const [replyIssue, setReplyIssue] = useState<IssueResponse | null>(null);

  // Split issues by solved/unsolved
  const issues = data?.data || [];
  const unsolved = issues.filter((issue) => !issue.support_replies || issue.support_replies.length === 0);
  const solved = issues.filter((issue) => issue.support_replies && issue.support_replies.length > 0);

  const wrapTable = (title: string, description: string, table: ReactNode) => {
    if (appearance !== "desk") return table;
    return (
      <Card className={cn("overflow-hidden", liquidGlass)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0">{table}</CardContent>
      </Card>
    );
  };

  const tabs = (
    <Tabs value={tab} onValueChange={setTab} className="w-full">
      <TabsList className="mb-4">
        <TabsTrigger value="unsolved">Unsolved Issues</TabsTrigger>
        <TabsTrigger value="solved">Solved Issues</TabsTrigger>
      </TabsList>
      <TabsContent value="unsolved">
        {wrapTable(
          "Unsolved",
          `${unsolved.length.toLocaleString()} issues waiting for a reply`,
          <IssuesTable
            issues={unsolved}
            actions={(issue) => (
              <div className="flex gap-2">
                <Button size="icon" variant="ghost" onClick={() => setReplyIssue(issue)} title="Reply">
                  <FiMessageCircle className="w-5 h-5" />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => {/* TODO: handle delete */}} title="Delete">
                  <FiTrash2 className="w-5 h-5 text-red-500" />
                </Button>
              </div>
            )}
          />,
        )}
        <IssuesReplyDialog
          open={!!replyIssue}
          onClose={() => setReplyIssue(null)}
          issue={replyIssue}
          onSubmit={() => setReplyIssue(null)} // TODO: implement API call
        />
      </TabsContent>
      <TabsContent value="solved">
        {wrapTable(
          "Solved",
          `${solved.length.toLocaleString()} issues with a reply`,
          <IssuesTable
            issues={solved}
            actions={() => (
              <Button size="icon" variant="ghost" onClick={() => {/* TODO: handle delete */}} title="Delete">
                <FiTrash2 className="w-5 h-5 text-red-500" />
              </Button>
            )}
          />,
        )}
      </TabsContent>
    </Tabs>
  );

  return tabs;
}
