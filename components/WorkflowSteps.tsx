type WorkflowStepsProps = {
  steps: string[];
  currentStep: number;
};

export function WorkflowSteps({ steps, currentStep }: WorkflowStepsProps) {
  return (
    <ol className="workflow-steps" aria-label="Crop lifecycle workflow">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isComplete = stepNumber < currentStep;
        const isCurrent = stepNumber === currentStep;

        return (
          <li
            key={step}
            className={`workflow-step${isComplete ? " complete" : ""}${isCurrent ? " current" : ""}`}
          >
            <span className="workflow-step-number">{stepNumber}</span>
            <span className="workflow-step-label">{step}</span>
          </li>
        );
      })}
    </ol>
  );
}
