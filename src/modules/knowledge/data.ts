import { must, type Client } from "@/shared/supabase/server";

/** The questions of a project for its list, in the order they were put (the view computes their status). */
export async function loadQuestions(supabase: Client, projectId: string) {
  return must(
    await supabase
      .from("v_knowledge_questions")
      .select(
        "question_id, position, question, status, decision, outcome, review_on",
      )
      .eq("project_id", projectId)
      .order("position"),
  );
}

/** Everything the question page shows; null when it does not exist or belongs to another project. */
export async function loadQuestion(
  supabase: Client,
  projectId: string,
  questionId: string,
) {
  const [
    questionRes,
    viewRes,
    statementsRes,
    optionsRes,
    projectRes,
    siblingsRes,
  ] = await Promise.all([
    supabase
      .from("knowledge_questions")
      .select("*")
      .eq("id", questionId)
      .eq("project_id", projectId)
      .maybeSingle(),
    supabase
      .from("v_knowledge_questions")
      .select("status")
      .eq("question_id", questionId)
      .maybeSingle(),
    supabase
      .from("knowledge_statements")
      .select("*")
      .eq("question_id", questionId)
      .order("position"),
    supabase
      .from("knowledge_options")
      .select("*")
      .eq("question_id", questionId)
      .order("position"),
    supabase
      .from("research_projects")
      .select("key")
      .eq("id", projectId)
      .maybeSingle(),
    supabase
      .from("v_knowledge_questions")
      .select("question_id, position, status")
      .eq("project_id", projectId)
      .order("position"),
  ]);
  const question = must(questionRes);
  const view = must(viewRes);
  const project = must(projectRes);
  if (!question || !view || !project) return null;

  return {
    projectKey: project.key,
    question,
    status: view.status,
    statements: must(statementsRes),
    options: must(optionsRes),
    siblings: must(siblingsRes),
  };
}

/** The key of the project and the number of a question, for the tab title; null if it is not there. */
export async function loadQuestionTitle(supabase: Client, questionId: string) {
  return must(
    await supabase
      .from("v_knowledge_questions")
      .select("project_key, position")
      .eq("question_id", questionId)
      .maybeSingle(),
  );
}
