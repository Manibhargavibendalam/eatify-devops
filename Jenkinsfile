pipeline {
    agent any

    tools {
        nodejs 'NodeJS22'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timeout(time: 45, unit: 'MINUTES')
    }

    environment {
        PATH = "/usr/local/bin:/usr/bin:/bin:/snap/bin:${env.PATH}"
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm

                script {
                    def shortCommit = sh(
                        script: 'git rev-parse --short HEAD',
                        returnStdout: true
                    ).trim()

                    env.IMAGE_TAG = "ci-${env.BUILD_NUMBER}-${shortCommit}"
                }
            }
        }

        stage('Verify Tools') {
            steps {
                sh '''
                    git --version
                    node --version
                    npm --version
                    docker --version
                    /usr/local/bin/gitleaks version
                    trivy --version
                    kubectl version --client
                    helm version
                '''
            }
        }

        stage('Secret Scan') {
            steps {
                sh '''
                    /usr/local/bin/gitleaks git \
                      --redact --log-opts="--all" .
                '''
            }
        }

        stage('Backend Tests') {
            steps {
                dir('backend') {
                    sh '''
                        npm ci
                        npm test
                        npm audit --omit=dev --audit-level=high
                    '''
                }
            }
        }

        stage('Customer Quality Checks') {
            steps {
                dir('customer-frontend') {
                    sh '''
                        npm ci
                        npm run lint
                        npm run build
                    '''
                }
            }
        }

        stage('Vendor Quality Checks') {
            steps {
                dir('vendor-dashboard') {
                    sh '''
                        npm ci
                        npm run lint
                        npm run build
                    '''
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh '''
                    docker build --pull \
                      -t eatify-backend:$IMAGE_TAG backend/

                    docker build --pull \
                      -t eatify-customer:$IMAGE_TAG customer-frontend/

                    docker build --pull \
                      -t eatify-vendor:$IMAGE_TAG vendor-dashboard/
                '''
            }
        }

        stage('Container Tests') {
            steps {
                sh '''
                    docker run --rm --network none \
                      --entrypoint node \
                      eatify-backend:$IMAGE_TAG --test
                '''
            }
        }

        stage('Container Security Scan') {
            steps {
                sh '''
                    mkdir -p security/reports

                    for component in backend customer vendor
                    do
                        IMAGE="eatify-$component:$IMAGE_TAG"

                        trivy image --image-src docker \
                          --scanners vuln \
                          --severity HIGH,CRITICAL \
                          --format json \
                          --timeout 10m \
                          "$IMAGE" \
                          > "security/reports/$component.json"

                        trivy image --image-src docker \
                          --scanners vuln \
                          --severity CRITICAL \
                          --exit-code 1 \
                          --timeout 10m "$IMAGE"

                        trivy image --image-src docker \
                          --scanners vuln \
                          --severity HIGH \
                          --ignore-unfixed \
                          --exit-code 1 \
                          --timeout 10m "$IMAGE"
                    done
                '''
            }
        }

        stage('Validate Helm') {
            steps {
                sh '''
                    helm lint helm/eatify \
                      -f helm/eatify/values-local.yaml
                '''
            }
        }
    }

    post {
        always {
            archiveArtifacts(
                artifacts: 'security/reports/*.json',
                allowEmptyArchive: true
            )
        }

        success {
            echo "CI successful. Images built and scanned."
        }

        failure {
            echo "CI failed. Review the failed stage."
        }
    }
}
