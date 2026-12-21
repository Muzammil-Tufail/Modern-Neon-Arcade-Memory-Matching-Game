output "kubernetes_instances" {
  description = "Created Kubernetes EC2 instances"

  value = {
    for name, instance in aws_instance.k3s_nodes : name => {
      instance_id = instance.id
      public_ip   = instance.public_ip
      private_ip  = instance.private_ip
      public_dns  = instance.public_dns
    }
  }
}

output "kubernetes_security_group" {
  value = aws_security_group.k3s.id
}
