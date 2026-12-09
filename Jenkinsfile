
pipeline {
    agent any

    tools {
        nodejs 'Node22'
    }

    triggers {
        pollSCM('* * * * *')
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout(true)
        buildDiscarder(logRotator(numToKeepStr: '30'))
    }

    stages {

        stage('Descargar codigo') {
            steps {
                deleteDir()
                checkout scm
            }
        }

        stage('Verificar entorno') {
            steps {
                bat 'node -v'
                bat 'npm -v'
                bat 'git --version'
            }
        }

        stage('Instalar backend') {
            steps {
                dir('backend') {
                    bat 'npm ci'
                }
            }
        }

        stage('Pruebas unitarias') {
            steps {
                dir('backend') {
                    catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
                        bat 'npm run test:report'
                    }
                }
            }
        }

        stage('Pruebas de regresion') {
            steps {
                dir('backend') {
                    catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
                        bat 'npm run test:regression'
                    }
                }
            }
        }

        stage('Cobertura de codigo') {
            steps {
                dir('backend') {
                    catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
                        bat 'npm run test:coverage'
                    }
                }
            }
        }

        stage('Instalar frontend') {
            steps {
                dir('frontend') {
                    bat 'npm ci'
                }
            }
        }

        stage('Compilar frontend') {
            steps {
                dir('frontend') {
                    bat 'npm run build -- --configuration production'
                }
            }
        }
    }

    post {
        always {
            archiveArtifacts(
                artifacts: 'backend/reportes/**',
                allowEmptyArchive: true
            )

            publishHTML(target: [
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'backend/reportes',
                reportFiles: 'pruebas-unitarias.html',
                reportName: 'FisioLife - Reporte de calidad'
            ])
        }

        success {
            echo 'FISIOLIFE: PRUEBAS APROBADAS'
        }

        failure {
            echo 'FISIOLIFE: ERRORES DETECTADOS'
        }
    }
}
