variable "aws_region" {
  description = "AWS deployment region"
  type        = string
  default     = "us-east-1"
}

variable "vpc_id" {
  description = "Existing AWS VPC ID"
  type        = string
  default     = "vpc-09da34f38a3e4a375"
}

variable "subnet_id" {
  description = "Existing AWS subnet ID"
  type        = string
  default     = "subnet-0c2a6f340b80a37a8"
}

variable "ami_id" {
  description = "Ubuntu 24.04 AMI"
  type        = string
  default     = "ami-0a084a1652a5603a3"
}

variable "instance_type" {
  description = "EC2 instance type"
  type        = string
  default     = "t3.small"
}

variable "instance_profile_name" {
  description = "Existing IAM instance profile"
  type        = string
  default     = "Kubernetes-EC2-Profile"
}
