pipeline {
    agent any

    options {
        timestamps()
        skipDefaultCheckout(false)
    }

    stages {
        stage('Preparar backend') {
            steps {
                dir('backend') {
                    bat 'npm ci'
                }
            }
        }

        stage('Pruebas unitarias') {
            steps {
                dir('backend') {
                    bat 'npm run test:report'
                }
            }
        }

        stage('Compilar frontend') {
            steps {
                dir('frontend') {
                    bat 'npm ci'
                    bat 'npm run build'
                }
            }
        }
    }

    post {
        always {
            archiveArtifacts artifacts: 'backend/reportes/pruebas-unitarias.html,backend/reportes/pruebas-unitarias.json,backend/reportes/pruebas-unitarias.txt', allowEmptyArchive: true
            publishHTML(target: [
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'backend/reportes',
                reportFiles: 'pruebas-unitarias.html',
                reportName: 'Panel de pruebas HTML FisioLife'
            ])
        }
    }
}
