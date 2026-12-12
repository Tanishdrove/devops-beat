export type AzureTaskCategory =
  | "All"
  | "Build & Runtimes"
  | "Container & K8s"
  | "Cloud & IaC"
  | "Security & Quality"
  | "Artifacts & Testing";

export interface AzureMarketplaceTask {
  id: string;
  label: string;
  category: Exclude<AzureTaskCategory, "All">;
  description: string;
  yamlSnippet: string;
}

export const AZURE_TASK_CATEGORIES: AzureTaskCategory[] = [
  "All",
  "Build & Runtimes",
  "Container & K8s",
  "Cloud & IaC",
  "Security & Quality",
  "Artifacts & Testing",
];

export const AZURE_MARKETPLACE_TASKS: AzureMarketplaceTask[] = [
  // Build & Runtimes
  {
    id: "NodeTool@0",
    label: "NodeTool@0",
    category: "Build & Runtimes",
    description: "Install a specific Node.js version",
    yamlSnippet: `          - task: NodeTool@0
            displayName: Use Node.js 22.x
            inputs:
              versionSpec: 22.x`,
  },
  {
    id: "UsePythonVersion@0",
    label: "UsePythonVersion@0",
    category: "Build & Runtimes",
    description: "Select Python version on agent",
    yamlSnippet: `          - task: UsePythonVersion@0
            displayName: Use Python 3.12
            inputs:
              versionSpec: "3.12"`,
  },
  {
    id: "GoTool@0",
    label: "GoTool@0",
    category: "Build & Runtimes",
    description: "Install Go toolchain",
    yamlSnippet: `          - task: GoTool@0
            displayName: Use Go 1.23
            inputs:
              version: "1.23"`,
  },
  {
    id: "DotNetCoreCLI@2",
    label: "DotNetCoreCLI@2",
    category: "Build & Runtimes",
    description: "Build, test, or publish .NET projects",
    yamlSnippet: `          - task: DotNetCoreCLI@2
            displayName: dotnet test
            inputs:
              command: test
              projects: "**/*.csproj"`,
  },
  {
    id: "Maven@4",
    label: "Maven@4",
    category: "Build & Runtimes",
    description: "Build and test Java Maven projects",
    yamlSnippet: `          - task: Maven@4
            displayName: Maven package
            inputs:
              mavenPomFile: pom.xml
              goals: package`,
  },
  {
    id: "Gradle@3",
    label: "Gradle@3",
    category: "Build & Runtimes",
    description: "Build using Gradle wrapper",
    yamlSnippet: `          - task: Gradle@3
            displayName: Gradle build
            inputs:
              gradleWrapperFile: gradlew
              tasks: build`,
  },
  {
    id: "Cache@2",
    label: "Cache@2",
    category: "Build & Runtimes",
    description: "Cache dependencies between runs",
    yamlSnippet: `          - task: Cache@2
            displayName: Cache npm modules
            inputs:
              key: 'npm | "$(Agent.OS)" | package-lock.json'
              path: $(System.DefaultWorkingDirectory)/node_modules`,
  },
  {
    id: "Npm@1",
    label: "Npm@1",
    category: "Build & Runtimes",
    description: "Run npm install or custom commands",
    yamlSnippet: `          - task: Npm@1
            displayName: npm ci
            inputs:
              command: ci`,
  },

  // Container & K8s
  {
    id: "Docker@2",
    label: "Docker@2",
    category: "Container & K8s",
    description: "Build and push container images",
    yamlSnippet: `          - task: Docker@2
            displayName: Build and push image
            inputs:
              command: buildAndPush
              repository: myorg/app
              dockerfile: Dockerfile
              tags: $(Build.BuildId)`,
  },
  {
    id: "DockerCompose@0",
    label: "DockerCompose@0",
    category: "Container & K8s",
    description: "Build or run Docker Compose services",
    yamlSnippet: `          - task: DockerCompose@0
            displayName: Run docker-compose
            inputs:
              dockerComposeFile: docker-compose.yml
              action: Run a Docker Compose command`,
  },
  {
    id: "HelmInstaller@1",
    label: "HelmInstaller@1",
    category: "Container & K8s",
    description: "Install Helm CLI on agent",
    yamlSnippet: `          - task: HelmInstaller@1
            displayName: Install Helm
            inputs:
              helmVersionToInstall: latest`,
  },
  {
    id: "HelmDeploy@0",
    label: "HelmDeploy@0",
    category: "Container & K8s",
    description: "Deploy or upgrade a Helm chart",
    yamlSnippet: `          - task: HelmDeploy@0
            displayName: Helm upgrade
            inputs:
              connectionType: Kubernetes Service Connection
              command: upgrade
              chartType: FilePath
              chartPath: ./chart
              releaseName: app`,
  },
  {
    id: "Kubernetes@1",
    label: "Kubernetes@1",
    category: "Container & K8s",
    description: "Run kubectl commands against cluster",
    yamlSnippet: `          - task: Kubernetes@1
            displayName: kubectl apply
            inputs:
              command: apply
              arguments: -f k8s/`,
  },
  {
    id: "KubernetesManifest@1",
    label: "KubernetesManifest@1",
    category: "Container & K8s",
    description: "Deploy or bake K8s manifests",
    yamlSnippet: `          - task: KubernetesManifest@1
            displayName: Deploy manifests
            inputs:
              action: deploy
              manifests: k8s/deployment.yaml`,
  },

  // Cloud & IaC
  {
    id: "TerraformInstaller@1",
    label: "TerraformInstaller@1",
    category: "Cloud & IaC",
    description: "Install Terraform binary",
    yamlSnippet: `          - task: TerraformInstaller@1
            displayName: Install Terraform
            inputs:
              terraformVersion: latest`,
  },
  {
    id: "TerraformTaskV4@4",
    label: "TerraformTaskV4@4",
    category: "Cloud & IaC",
    description: "Run Terraform init, plan, or apply",
    yamlSnippet: `          - task: TerraformTaskV4@4
            displayName: Terraform apply
            inputs:
              provider: azurerm
              command: apply
              workingDirectory: $(System.DefaultWorkingDirectory)/infra`,
  },
  {
    id: "AzureCLI@2",
    label: "AzureCLI@2",
    category: "Cloud & IaC",
    description: "Run Azure CLI bash/pwsh scripts",
    yamlSnippet: `          - task: AzureCLI@2
            displayName: Run Azure CLI
            inputs:
              azureSubscription: prod-service-connection
              scriptType: bash
              scriptLocation: inlineScript
              inlineScript: az aks get-credentials -g rg-prod -n aks-prod`,
  },
  {
    id: "AzureWebApp@1",
    label: "AzureWebApp@1",
    category: "Cloud & IaC",
    description: "Deploy to Azure App Service",
    yamlSnippet: `          - task: AzureWebApp@1
            displayName: Deploy Azure Web App
            inputs:
              azureSubscription: prod-service-connection
              appName: my-web-app`,
  },
  {
    id: "AzureFunctionApp@2",
    label: "AzureFunctionApp@2",
    category: "Cloud & IaC",
    description: "Deploy Azure Functions app",
    yamlSnippet: `          - task: AzureFunctionApp@2
            displayName: Deploy Function App
            inputs:
              connectedServiceNameARM: prod-service-connection
              appName: my-func-app`,
  },
  {
    id: "AzureKeyVault@2",
    label: "AzureKeyVault@2",
    category: "Cloud & IaC",
    description: "Fetch secrets from Azure Key Vault",
    yamlSnippet: `          - task: AzureKeyVault@2
            displayName: Fetch Key Vault secrets
            inputs:
              azureSubscription: prod-service-connection
              KeyVaultName: prod-kv
              SecretsFilter: "*"`,
  },
  {
    id: "AWSCLI@1",
    label: "AWSCLI@1",
    category: "Cloud & IaC",
    description: "Run AWS CLI commands",
    yamlSnippet: `          - task: AWSCLI@1
            displayName: Run AWS CLI
            inputs:
              awsCredentials: aws-prod
              regionName: us-east-1
              awsCommand: sts
              awsSubCommand: get-caller-identity`,
  },

  // Security & Quality
  {
    id: "SonarQubePrepare@6",
    label: "SonarQubePrepare@6",
    category: "Security & Quality",
    description: "Prepare SonarQube analysis config",
    yamlSnippet: `          - task: SonarQubePrepare@6
            displayName: Prepare SonarQube
            inputs:
              SonarQube: sonarqube-conn
              scannerMode: CLI
              configMode: manual
              cliProjectKey: my-app`,
  },
  {
    id: "SonarQubeAnalyze@6",
    label: "SonarQubeAnalyze@6",
    category: "Security & Quality",
    description: "Run SonarQube code analysis",
    yamlSnippet: `          - task: SonarQubeAnalyze@6
            displayName: Run SonarQube analysis`,
  },
  {
    id: "Trivy@1",
    label: "Trivy@1",
    category: "Security & Quality",
    description: "Scan images/filesystems for CVEs",
    yamlSnippet: `          - task: Trivy@1
            displayName: Trivy vulnerability scan
            inputs:
              image: myorg/app:$(Build.BuildId)
              severities: CRITICAL,HIGH`,
  },
  {
    id: "SnykSecurityScan@1",
    label: "SnykSecurityScan@1",
    category: "Security & Quality",
    description: "Scan dependencies & containers via Snyk",
    yamlSnippet: `          - task: SnykSecurityScan@1
            displayName: Snyk security scan
            inputs:
              serviceConnectionEndpoint: snyk-conn
              testType: app`,
  },

  // Artifacts & Testing
  {
    id: "PublishTestResults@2",
    label: "PublishTestResults@2",
    category: "Artifacts & Testing",
    description: "Publish JUnit/NUnit/xUnit test results",
    yamlSnippet: `          - task: PublishTestResults@2
            displayName: Publish JUnit results
            inputs:
              testResultsFormat: JUnit
              testResultsFiles: "**/junit.xml"`,
  },
  {
    id: "PublishCodeCoverageResults@2",
    label: "PublishCodeCoverageResults@2",
    category: "Artifacts & Testing",
    description: "Publish Cobertura/JaCoCo coverage",
    yamlSnippet: `          - task: PublishCodeCoverageResults@2
            displayName: Publish coverage
            inputs:
              summaryFileLocation: $(System.DefaultWorkingDirectory)/coverage/cobertura-coverage.xml`,
  },
  {
    id: "PublishPipelineArtifact@1",
    label: "PublishPipelineArtifact@1",
    category: "Artifacts & Testing",
    description: "Publish build artifacts to pipeline",
    yamlSnippet: `          - task: PublishPipelineArtifact@1
            displayName: Publish build artifact
            inputs:
              targetPath: $(Build.ArtifactStagingDirectory)
              artifact: drop`,
  },
  {
    id: "ArtifactoryGenericUpload@2",
    label: "ArtifactoryGenericUpload@2",
    category: "Artifacts & Testing",
    description: "Upload artifacts to JFrog Artifactory",
    yamlSnippet: `          - task: ArtifactoryGenericUpload@2
            displayName: Upload to Artifactory
            inputs:
              artifactoryService: jfrog-conn
              specSource: taskConfiguration
              fileSpec: '{"files":[{"pattern":"dist/*","target":"libs-release-local/"}]}'`,
  },
];
