pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/Muzammil-Tufail/Modern-Neon-Arcade-Memory-Matching-Game.git'
            }
        }

        stage('Source Validation') {
            steps {
                sh '''
                    test -f index.html
                    test -f Dockerfile
                    test -f nginx.conf
                    echo "Source files verified"
                '''
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    docker build -t memory-quest:jenkins .
                '''
            }
        }

        stage('Pipeline Complete') {
            steps {
                echo 'Memory Quest pipeline completed'
            }
        }
    }
}