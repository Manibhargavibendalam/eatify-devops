resource "aws_launch_template" "worker" {
  name_prefix = "${var.name_prefix}-worker-"

  description = "Eatify EKS worker node security configuration"

  update_default_version = true

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
    http_protocol_ipv6          = "disabled"
    instance_metadata_tags      = "disabled"
  }

  block_device_mappings {
    device_name = "/dev/xvda"

    ebs {
      volume_size           = var.disk_size
      volume_type           = "gp3"
      encrypted             = true
      delete_on_termination = true
    }
  }

  tags = {
    Name      = "${var.name_prefix}-worker-template"
    Component = "eks-launch-template"
  }
}
