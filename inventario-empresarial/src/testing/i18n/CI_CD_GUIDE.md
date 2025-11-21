# Guía de Integración con CI/CD - Sistema de Testing de Idiomas

## 📋 Descripción

Esta guía proporciona instrucciones detalladas para integrar el sistema de testing de idiomas en pipelines de CI/CD populares.

## 🚀 Plataformas Soportadas

- ✅ **GitHub Actions**
- ✅ **GitLab CI**
- ✅ **Jenkins**
- ✅ **Azure DevOps**
- ✅ **CircleCI**
- ✅ **Bitbucket Pipelines**

---

## 🐙 GitHub Actions

### Configuración Básica (.github/workflows/i18n-tests.yml)

```yaml
name: Tests de Idiomas

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  i18n-tests:
    runs-on: ubuntu-latest
    
    strategy:
      matrix:
        node-version: [18.x, 20.x]
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Configurar Node.js
      uses: actions/setup-node@v4
      with:
        node-version: ${{ matrix.node-version }}
        cache: 'pnpm'
    
    - name: Instalar dependencias
      run: pnpm install --frozen-lockfile
    
    - name: Instalar dependencias de testing
      run: pnpm install --save-dev jest @types/jest @testing-library/react @testing-library/jest-dom ts-jest ts-node
    
    - name: Ejecutar tests de idiomas
      run: npm run test:i18n:ci
      env:
        NODE_ENV: test
        CI: true
    
    - name: Generar reporte de cobertura
      run: npm run test:coverage
      continue-on-error: true
    
    - name: Subir artifacts
      uses: actions/upload-artifact@v4
      if: always()
      with:
        name: i18n-test-reports-${{ matrix.node-version }}
        path: |
          test-reports/
          test-artifacts/
        retention-days: 30
    
    - name: Comentario de PR (opcional)
      uses: actions/github-script@v7
      if: github.event_name == 'pull_request'
      with:
        script: |
          const fs = require('fs');
          const path = require('path');
          
          try {
            const reportPath = 'test-reports/summary.json';
            if (fs.existsSync(reportPath)) {
              const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
              const comment = `## 📊 Reporte de Tests de Idiomas
              
              - **Tests ejecutados**: ${report.summary?.totalTests || 0}
              - **Tests pasados**: ${report.summary?.passed || 0}
              - **Tests fallidos**: ${report.summary?.failed || 0}
              - **Tasa de éxito**: ${report.summary?.successRate || 'N/A'}
              
              ### Por idioma:
              ${Object.entries(report.languages || {}).map(([lang, data]) => 
                `- **${lang}**: ${data.passed}/${data.tests} tests pasados`
              ).join('\n')}
              `;
              
              github.rest.issues.createComment({
                issue_number: context.issue.number,
                owner: context.repo.owner,
                repo: context.repo.repo,
                body: comment
              });
            }
          } catch (error) {
            console.log('Error generando comentario:', error);
          }
```

### Configuración con Matrices de Testing (.github/workflows/i18n-matrix.yml)

```yaml
name: Tests de Idiomas (Matriz)

on:
  schedule:
    - cron: '0 2 * * *'  # Ejecutar diariamente a las 2 AM
  workflow_dispatch:

jobs:
  test-per-language:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        language: [es, en, fr, de, it, pt, zh, ja, ar, he, fa, ru]
        include:
          - language: ar
            rtl: true
          - language: he
            rtl: true
          - language: fa
            rtl: true
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Configurar Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20.x'
        cache: 'pnpm'
    
    - name: Instalar dependencias
      run: pnpm install --frozen-lockfile
    
    - name: Ejecutar tests para idioma ${{ matrix.language }}
      run: npm run test:language -- ${{ matrix.language }}
      env:
        LANGUAGE: ${{ matrix.language }}
        IS_RTL: ${{ matrix.rtl || false }}
    
    - name: Subir reporte específico del idioma
      uses: actions/upload-artifact@v4
      if: always()
      with:
        name: i18n-report-${{ matrix.language }}
        path: test-reports/${{ matrix.language }}/
    
    - name: Notificar fallos en idiomas críticos
      if: failure() && contains(fromJson('["es", "en", "ar"]'), matrix.language)
      uses: actions/github-script@v7
      with:
        script: |
          github.rest.issues.create({
            owner: context.repo.owner,
            repo: context.repo.repo,
            title: `🚨 Fallo en tests de idioma: ${{ matrix.language }}`,
            body: `Se han detectado fallos en los tests de idiomas para **${{ matrix.language }}**.
            
            Por favor revisa los artifacts adjuntos para más detalles.`,
            labels: ['bug', 'i18n', 'urgent']
          });
```

---

## 🦊 GitLab CI

### Configuración Básica (.gitlab-ci.yml)

```yaml
stages:
  - install
  - test
  - report

variables:
  NODE_VERSION: "20"
  CI_DEBUG_TRACE: "false"

cache:
  paths:
    - node_modules/
    - .pnpm-store/

install_dependencies:
  stage: install
  image: node:${NODE_VERSION}-alpine
  before_script:
    - npm install -g pnpm
  script:
    - pnpm install --frozen-lockfile
  artifacts:
    paths:
      - node_modules/
    expire_in: 1 hour

i18n_tests:
  stage: test
  image: node:${NODE_VERSION}-alpine
  dependencies:
    - install_dependencies
  before_script:
    - npm install -g pnpm
  script:
    - npm run test:i18n:ci
  artifacts:
    reports:
      junit: test-reports/junit.xml
      coverage_report:
        coverage_format: cobertura
        path: test-reports/cobertura-coverage.xml
    paths:
      - test-reports/
      - test-artifacts/
    expire_in: 1 week
  coverage: '/Lines\s*:\s*\d+.\d*%/'
  rules:
    - if: '$CI_PIPELINE_SOURCE == "merge_request_event"'
    - if: '$CI_COMMIT_BRANCH == "main"'

per_language_tests:
  stage: test
  image: node:${NODE_VERSION}-alpine
  dependencies:
    - install_dependencies
  parallel:
    matrix:
      - LANGUAGE: [es, en, fr, de, it, pt, zh, ja, ar, he, fa, ru]
  before_script:
    - npm install -g pnpm
  script:
    - npm run test:language -- $LANGUAGE
  artifacts:
    reports:
      junit: test-reports/junit-$LANGUAGE.xml
    paths:
      - test-reports/$LANGUAGE/
    expire_in: 1 week
  rules:
    - if: '$CI_PIPELINE_SOURCE == "schedule"'

rtl_specific_tests:
  stage: test
  image: node:${NODE_VERSION}-alpine
  dependencies:
    - install_dependencies
  before_script:
    - npm install -g pnpm
  script:
    - npm run test:rtl:languages
  artifacts:
    reports:
      junit: test-reports/junit-rtl.xml
    paths:
      - test-reports/rtl/
    expire_in: 1 week
  rules:
    - if: '$RTL_TESTS == "true"'
    - if: '$CI_COMMIT_AUTHOR =~ /@company\.com$/'  # Solo para empleados

generate_reports:
  stage: report
  image: node:${NODE_VERSION}-alpine
  dependencies:
    - i18n_tests
  before_script:
    - npm install -g pnpm
  script:
    - npm run test:report
  artifacts:
    paths:
      - public/i18n-reports/
    expire_in: 1 month
  rules:
    - if: '$CI_COMMIT_BRANCH == "main"'
    - if: '$CI_PIPELINE_SOURCE == "schedule"'

notify_failures:
  stage: report
  image: alpine:latest
  dependencies: []
  before_script:
    - apk add --no-cache curl
  script:
    - |
      if [ "$CI_JOB_STATUS" = "failed" ]; then
        curl -X POST "$SLACK_WEBHOOK_URL" \
          -H 'Content-type: application/json' \
          --data "{
            \"text\": \"🚨 Fallo en tests de idiomas\",
            \"attachments\": [{
              \"color\": \"danger\",
              \"fields\": [{
                \"title\": \"Proyecto\",
                \"value\": \"$CI_PROJECT_NAME\",
                \"short\": true
              }, {
                \"title\": \"Rama\",
                \"value\": \"$CI_COMMIT_REF_NAME\",
                \"short\": true
              }, {
                \"title\": \"Commit\",
                \"value\": \"$CI_COMMIT_SHA\",
                \"short\": true
              }]
            }]
          }"
      fi
  rules:
    - if: '$CI_COMMIT_BRANCH == "main"'
      when: on_failure
```

---

## 🔧 Jenkins

### Configuración de Pipeline (Jenkinsfile)

```groovy
pipeline {
    agent any
    
    environment {
        NODE_VERSION = '20'
        CI = 'true'
        NODE_ENV = 'test'
    }
    
    options {
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timeout(time: 30, unit: 'MINUTES')
    }
    
    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }
        
        stage('Setup') {
            steps {
                script {
                    def nodeHome = tool name: 'NodeJS', type: 'nodesh'
                    env.PATH = "${nodeHome}/bin:${env.PATH}"
                }
                sh 'npm install -g pnpm'
                sh 'pnpm install --frozen-lockfile'
            }
        }
        
        stage('Install Test Dependencies') {
            steps {
                sh 'pnpm install --save-dev jest @types/jest @testing-library/react @testing-library/jest-dom ts-jest ts-node'
            }
        }
        
        stage('I18n Tests') {
            parallel {
                stage('Complete Tests') {
                    steps {
                        sh 'npm run test:i18n:ci'
                    }
                    post {
                        always {
                            archiveArtifacts artifacts: 'test-reports/**/*', allowEmptyArchive: true
                            publishHTML([
                                allowMissing: false,
                                alwaysLinkToLastBuild: true,
                                keepAll: true,
                                reportDir: 'test-reports',
                                reportFiles: 'index.html',
                                reportName: 'I18n Test Report'
                            ])
                        }
                    }
                }
                
                stage('Per Language Tests') {
                    steps {
                        script {
                            def languages = ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru']
                            languages.each { language ->
                                sh "npm run test:language -- ${language}"
                            }
                        }
                    }
                }
                
                stage('RTL Tests') {
                    when {
                        anyOf {
                            branch 'main'
                            changeRequest()
                        }
                    }
                    steps {
                        sh 'npm run test:rtl:languages'
                    }
                }
            }
        }
        
        stage('Coverage Analysis') {
            steps {
                sh 'npm run test:coverage'
            }
            post {
                always {
                    publishHTML([
                        allowMissing: false,
                        alwaysLinkToLastBuild: true,
                        keepAll: true,
                        reportDir: 'test-reports/coverage',
                        reportFiles: 'index.html',
                        reportName: 'Coverage Report'
                    ])
                }
            }
        }
        
        stage('Generate Reports') {
            steps {
                sh 'npm run test:report'
            }
            post {
                success {
                    emailext (
                        subject: "✅ I18n Tests Passed - ${env.JOB_NAME} - ${env.BUILD_NUMBER}",
                        body: """
                        <h3>Tests de idiomas completados exitosamente</h3>
                        <p><b>Proyecto:</b> ${env.JOB_NAME}</p>
                        <p><b>Build:</b> ${env.BUILD_NUMBER}</p>
                        <p><b>Rama:</b> ${env.BRANCH_NAME}</p>
                        <p><a href="${env.BUILD_URL}">Ver build completo</a></p>
                        <p><a href="${env.BUILD_URL}report/">Ver reportes de testing</a></p>
                        """,
                        to: "${env.CHANGE_AUTHOR_EMAIL}",
                        recipientProviders: [developers(), requestor()]
                    )
                }
                failure {
                    emailext (
                        subject: "❌ I18n Tests Failed - ${env.JOB_NAME} - ${env.BUILD_NUMBER}",
                        body: """
                        <h3>Fallo en tests de idiomas</h3>
                        <p><b>Proyecto:</b> ${env.JOB_NAME}</p>
                        <p><b>Build:</b> ${env.BUILD_NUMBER}</p>
                        <p><b>Rama:</b> ${env.BRANCH_NAME}</p>
                        <p><a href="${env.BUILD_URL}">Ver build completo</a></p>
                        <p><a href="${env.BUILD_URL}report/">Ver reportes de testing</a></p>
                        <p><b>Commits recientes:</b></p>
                        <pre>${sh(script: 'git log --oneline -10', returnStdout: true)}</pre>
                        """,
                        to: "${env.CHANGE_AUTHOR_EMAIL}",
                        recipientProviders: [developers(), requestor()]
                    )
                }
            }
        }
    }
    
    post {
        always {
            cleanWs()
        }
        failure {
            slackSend(
                channel: '#i18n-tests',
                color: 'danger',
                message: "🚨 Fallo en tests de idiomas: ${env.JOB_NAME} - ${env.BUILD_NUMBER}"
            )
        }
    }
}
```

### Configuración de Jenkins con Docker

```groovy
pipeline {
    agent {
        docker {
            image 'node:20-alpine'
            args '-v /var/run/docker.sock:/var/run/docker.sock'
        }
    }
    
    stages {
        stage('Test') {
            steps {
                sh '''
                    apk add --no-cache git
                    npm install -g pnpm
                    pnpm install --frozen-lockfile
                    npm run test:i18n:ci
                '''
            }
        }
    }
}
```

---

## 🔵 Azure DevOps

### Configuración YAML (azure-pipelines.yml)

```yaml
trigger:
- main
- develop

pool:
  vmImage: 'ubuntu-latest'

variables:
  nodeVersion: '20.x'
  pnpmVersion: '8'

steps:
- task: NodeTool@0
  inputs:
    versionSpec: '$(nodeVersion)'
  displayName: 'Install Node.js'

- script: |
    npm install -g pnpm@$(pnpmVersion)
    pnpm install --frozen-lockfile
  displayName: 'Install dependencies'

- script: |
    pnpm install --save-dev jest @types/jest @testing-library/react @testing-library/jest-dom ts-jest ts-node
  displayName: 'Install test dependencies'

- script: |
    npm run test:i18n:ci
  displayName: 'Run I18n tests'
  env:
    CI: true
    NODE_ENV: test

- task: PublishTestResults@2
  condition: always()
  inputs:
    testResultsFiles: 'test-reports/junit.xml'
    testRunTitle: 'I18n Test Results'

- task: PublishCodeCoverageResults@1
  inputs:
    codeCoverageTool: Cobertura
    summaryFileLocation: 'test-reports/cobertura-coverage.xml'

- task: PublishBuildArtifacts@1
  inputs:
    PathtoPublish: 'test-reports'
    ArtifactName: 'i18n-test-reports'
    publishLocation: 'Container'

- script: |
    # Generar reporte en markdown para PR
    node src/testing/i18n/reporting/PrCommentGenerator.js
  displayName: 'Generate PR comment'
  condition: and(succeeded(), eq(variables['Build.Reason'], 'PullRequest'))

- task: npm@1
  inputs:
    command: 'custom'
    customCommand: 'run test:report'
  displayName: 'Generate final reports'
  condition: and(succeeded(), in(variables['Build.Reason'], 'Manual', 'Schedule'))
```

### Configuración con Matriz de Testing

```yaml
jobs:
- job: TestPerLanguage
  strategy:
    matrix:
      Spanish: { language: 'es' }
      English: { language: 'en' }
      French: { language: 'fr' }
      German: { language: 'de' }
      Arabic: { language: 'ar', rtl: true }
      Hebrew: { language: 'he', rtl: true }
      Persian: { language: 'fa', rtl: true }
  
  pool:
    vmImage: 'ubuntu-latest'
  
  steps:
  - task: NodeTool@0
    inputs:
      versionSpec: '20.x'
  
  - script: |
      npm install -g pnpm
      pnpm install --frozen-lockfile
      pnpm install --save-dev jest @types/jest @testing-library/react
    displayName: 'Setup'
  
  - script: |
      npm run test:language -- $(language)
    displayName: 'Test $(language)'
    env:
      LANGUAGE: $(language)
      IS_RTL: $(rtl)
  
  - task: PublishTestResults@2
    condition: always()
    inputs:
      testResultsFiles: 'test-reports/junit-$(language).xml'
```

---

## 🟣 CircleCI

### Configuración (.circleci/config.yml)

```yaml
version: 2.1

orbs:
  node: circleci/node@5

executors:
  node-executor:
    docker:
      - image: cimg/node:20.10

jobs:
  install-dependencies:
    executor: node-executor
    steps:
      - checkout
      - node/install-packages:
          pkg-manager: pnpm
      - persist_to_workspace:
          root: ~/project
          paths:
            - node_modules

  i18n-tests:
    executor: node-executor
    parallelism: 3
    steps:
      - checkout
      - attach_workspace:
          at: ~/project
      - run:
          name: Install test dependencies
          command: pnpm install --save-dev jest @types/jest @testing-library/react @testing-library/jest-dom ts-jest ts-node
      - run:
          name: Run I18n tests
          command: npm run test:i18n:ci
          environment:
            CI: true
            NODE_ENV: test
      - store_test_results:
          path: test-reports
      - store_artifacts:
          path: test-reports
          destination: i18n-reports

  per-language-tests:
    executor: node-executor
    parallelism: 12
    matrix:
      parameters:
        language: [es, en, fr, de, it, pt, zh, ja, ar, he, fa, ru]
    steps:
      - checkout
      - attach_workspace:
          at: ~/project
      - run:
          name: Test << matrix.language >>
          command: npm run test:language -- << matrix.language >>
          environment:
            LANGUAGE: << matrix.language >>
      - store_test_results:
          path: test-reports/<< matrix.language >>
      - store_artifacts:
          path: test-reports/<< matrix.language >>
          destination: i18n-reports-<< matrix.language >>

  generate-reports:
    executor: node-executor
    steps:
      - checkout
      - attach_workspace:
          at: ~/project
      - run:
          name: Generate reports
          command: npm run test:report
      - store_artifacts:
          path: public/i18n-reports

workflows:
  version: 2
  test_and_deploy:
    jobs:
      - install-dependencies
      - i18n-tests:
          requires:
            - install-dependencies
      - per-language-tests:
          requires:
            - install-dependencies
      - generate-reports:
          requires:
            - i18n-tests
            - per-language-tests
```

---

## 🪣 Bitbucket Pipelines

### Configuración (bitbucket-pipelines.yml)

```yaml
image: node:20-alpine

pipelines:
  default:
    - step:
        name: Install Dependencies
        image: node:20-alpine
        caches:
          - node
        script:
          - apk add --no-cache git
          - npm install -g pnpm
          - pnpm install --frozen-lockfile
          - pnpm install --save-dev jest @types/jest @testing-library/react @testing-library/jest-dom ts-jest ts-node
        artifacts:
          - node_modules/**

  branches:
    main:
      - step:
          name: I18n Tests
          image: node:20-alpine
          caches:
            - node
          script:
            - npm run test:i18n:ci
          artifacts:
            - test-reports/***
          services:
            - docker
      - step:
          name: Generate Reports
          image: node:20-alpine
          caches:
            - node
          script:
            - npm run test:report
          artifacts:
            - public/i18n-reports/***
      - step:
          name: Deploy Reports
          image: alpine:latest
          script:
            - apk add --no-cache curl
            - |
              if [ -d "public/i18n-reports" ]; then
                # Subir reportes a tu servidor de hosting
                rsync -avz public/i18n-reports/ user@server:/var/www/html/reports/
              fi
          artifacts:
            - public/i18n-reports/**

    develop:
      - step:
          name: I18n Tests (Development)
          image: node:20-alpine
          caches:
            - node
          script:
            - npm run test:i18n:verbose
          artifacts:
            - test-reports/***

definitions:
  caches:
    node: $HOME/.pnpm-store
```

---

## 🚨 Notificaciones y Alertas

### Slack Integration

```javascript
// slack-notifier.js
const { WebClient } = require('@slack/web-api');

const slack = new WebClient(process.env.SLACK_BOT_TOKEN);

async function notifyTestResults(results) {
  const { summary, languages, issues } = results;
  
  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: `🌐 Reporte de Tests de Idiomas - ${summary.successRate}`
      }
    },
    {
      type: 'section',
      fields: [
        {
          type: 'mrkdwn',
          text: `*Tests ejecutados:*\n${summary.totalTests}`
        },
        {
          type: 'mrkdwn',
          text: `*Tests pasados:*\n${summary.passed}`
        },
        {
          type: 'mrkdwn',
          text: `*Tests fallidos:*\n${summary.failed}`
        }
      ]
    }
  ];

  if (issues.length > 0) {
    blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*⚠️ Problemas encontrados:*\n${issues.slice(0, 5).map(issue => 
          `• ${issue.type} en ${issue.language}: ${issue.key}`
        ).join('\n')}${issues.length > 5 ? `\n... y ${issues.length - 5} más` : ''}`
      }
    });
  }

  await slack.chat.postMessage({
    channel: process.env.SLACK_CHANNEL,
    blocks: blocks
  });
}

module.exports = { notifyTestResults };
```

### Email Notifications

```javascript
// email-notifier.js
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

async function sendTestReport(results, recipients) {
  const { summary, issues, coverage } = results;
  
  const html = `
    <h2>🌐 Reporte de Tests de Idiomas</h2>
    
    <h3>📊 Resumen General</h3>
    <ul>
      <li><strong>Total de tests:</strong> ${summary.totalTests}</li>
      <li><strong>Tests pasados:</strong> ${summary.passed}</li>
      <li><strong>Tests fallidos:</strong> ${summary.failed}</li>
      <li><strong>Tasa de éxito:</strong> ${summary.successRate}</li>
    </ul>
    
    <h3>📈 Cobertura por Idioma</h3>
    <table border="1" style="border-collapse: collapse;">
      <tr><th>Idioma</th><th>Tests</th><th>Pasados</th><th>Cobertura</th></tr>
      ${Object.entries(coverage).map(([lang, data]) => 
        `<tr><td>${lang}</td><td>${data.total}</td><td>${data.passed}</td><td>${data.coverage}%</td></tr>`
      ).join('')}
    </table>
    
    ${issues.length > 0 ? `
    <h3>⚠️ Problemas Detectados</h3>
    <ul>
      ${issues.slice(0, 10).map(issue => 
        `<li><strong>${issue.type}</strong> en ${issue.language}: ${issue.key} - ${issue.description}</li>`
      ).join('')}
    </ul>
    ` : ''}
    
    <p><a href="${process.env.REPORTS_URL}">Ver reporte completo</a></p>
  `;

  await transporter.sendMail({
    from: 'i18n-tests@company.com',
    to: recipients.join(', '),
    subject: `🌐 Reporte de Tests de Idiomas - ${summary.successRate}`,
    html: html
  });
}

module.exports = { sendTestReport };
```

---

## 📋 Checklists de Implementación

### ✅ Pre-implementación

- [ ] Verificar que el sistema de testing está instalado correctamente
- [ ] Configurar variables de entorno necesarias
- [ ] Probar ejecución local de tests
- [ ] Verificar configuración de i18n
- [ ] Preparar estructura de directorios para reportes

### ✅ Durante la implementación

- [ ] Configurar secrets para notificaciones
- [ ] Establecer umbrales de cobertura
- [ ] Configurar artifacts y reportes
- [ ] Probar en rama de feature
- [ ] Validar notificaciones

### ✅ Post-implementación

- [ ] Monitorear primera ejecución en CI
- [ ] Configurar alertas para fallos
- [ ] Entrenar al equipo en interpretación de reportes
- [ ] Establecer proceso de revisión de fallos
- [ ] Documentar troubleshooting común

---

## 🛠️ Troubleshooting

### Problemas Comunes

**Tests timeout en CI:**
```yaml
# Aumentar timeout en configuración
- script: timeout 1800 npm run test:i18n:ci
  # O usar configuración paralela
```

**Reportes no se generan:**
```bash
# Verificar permisos de escritura
chmod -R 755 test-reports/

# Verificar variables de entorno
echo $NODE_ENV
```

**Falsos positivos en RTL:**
```javascript
// Configurar wait times específicos
const rtlConfig = {
  waitTime: 5000,
  retries: 3,
  screenshotDelay: 2000
};
```

### Scripts de Debug

```bash
# Test local con debugging
NODE_ENV=development npm run test:i18n:verbose

# Test específico con logs
DEBUG=i18n:* npm run test:language -- es

# Validar configuración
npm run test:validate

# Generar reporte de debugging
npm run test:debug
```

---

## 📞 Soporte

Para problemas con la integración de CI/CD:

1. Revisar logs del pipeline
2. Verificar variables de entorno
3. Comprobar configuración de artifacts
4. Validar conectividad con servicios externos
5. Consultar documentación específica de la plataforma CI/CD

**Slack:** #i18n-ci-support  
**Email:** i18n-support@company.com  
**Wiki:** https://wiki.company.com/i18n-testing
