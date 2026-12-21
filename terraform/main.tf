terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

locals {
  nodes = {
    control_plane = "k3s-control-plane"
    worker        = "k3s-worker"
  }

  ssm_userdata = <<-USERDATA
    #!/bin/bash
    set -e

    if ! command -v snap >/dev/null 2>&1; then
      apt-get update
      apt-get install -y snapd
    fi

    if ! snap list amazon-ssm-agent >/dev/null 2>&1; then
      snap install amazon-ssm-agent --classic
    fi

    systemctl enable --now snap.amazon-ssm-agent.amazon-ssm-agent.service
  USERDATA
}

resource "aws_security_group" "k3s" {
  name        = "memory-game-k3s-sg"
  description = "Security group for K3s Kubernetes nodes"
  vpc_id      = var.vpc_id

  ingress {
    description = "Kubernetes node-to-node communication"
    protocol    = "-1"
    from_port   = 0
    to_port     = 0
    self        = true
  }

  ingress {
    description = "HTTP application traffic"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS application traffic"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name    = "memory-game-k3s-sg"
    Project = "memory-game-devops"
  }
}

resource "aws_instance" "k3s_nodes" {
  for_each = local.nodes

  ami                    = var.ami_id
  instance_type          = var.instance_type
  subnet_id              = var.subnet_id
  vpc_security_group_ids = [aws_security_group.k3s.id]

  iam_instance_profile = var.instance_profile_name

  associate_public_ip_address = true

  user_data                   = local.ssm_userdata
  user_data_replace_on_change = true

  root_block_device {
    volume_size           = 20
    volume_type           = "gp3"
    encrypted             = true
    delete_on_termination = true
  }

  metadata_options {
    http_endpoint = "enabled"
    http_tokens   = "required"
  }

  tags = {
    Name    = each.value
    Project = "memory-game-devops"
    Role    = each.key
  }
}
