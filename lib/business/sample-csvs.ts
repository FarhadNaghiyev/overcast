export const SAMPLE_AZURE_CSV = [
  "ResourceId,ResourceName,ResourceType,MeterSubCategory,ManagedBy,CostInBillingCurrency,AvgCpuPercent",
  "/subscriptions/prod-01/resourceGroups/core/providers/Microsoft.Compute/disks/orphan-backup-disk-01,orphan-backup-disk-01,Managed Disk,Premium SSD P30,,148.50,",
  "/subscriptions/prod-01/resourceGroups/core/providers/Microsoft.Compute/disks/orphan-backup-disk-01,orphan-backup-disk-01,Managed Disk,Premium SSD P30,,22.10,",
  "/subscriptions/prod-01/resourceGroups/net/providers/Microsoft.Network/publicIPAddresses/legacy-gw-ip,legacy-gw-ip,Public IP,Standard Static,,4.20,",
  "/subscriptions/prod-01/resourceGroups/app/providers/Microsoft.Compute/virtualMachines/analytics-worker-01,analytics-worker-01,Virtual Machine,Standard_D8s_v5,,640.00,6.4",
  "/subscriptions/prod-01/resourceGroups/app/providers/Microsoft.Compute/virtualMachines/staging-api-vm,staging-api-vm,Virtual Machine,Standard_D4s_v5,,310.00,14.2",
  "/subscriptions/prod-01/resourceGroups/app/providers/Microsoft.Compute/virtualMachines/prod-web-01,prod-web-01,Virtual Machine,Standard_D4s_v5,,320.00,62.5",
  "/subscriptions/prod-01/resourceGroups/core/providers/Microsoft.Compute/disks/prod-db-disk,prod-db-disk,Managed Disk,Premium SSD P20,/subscriptions/prod-01/vms/prod-db-01,95.00,",
].join("\n");

export const SAMPLE_AWS_CSV = [
  "lineItem/ResourceId,resource_name,lineItem/ProductCode,product/instanceType,attached_to,lineItem/UnblendedCost,avg_cpu",
  "arn:aws:ec2:eu-central-1:123456789012:volume/vol-09ab12cd34ef,old-ebs-gp3-volume,Amazon EBS Volume,gp3,,86.40,",
  "arn:aws:ec2:eu-central-1:123456789012:elastic-ip/eipalloc-01ff98,unused-nat-eip,Elastic IP,standard,,3.65,",
  "arn:aws:ec2:eu-central-1:123456789012:instance/i-0a1b2c3d4e5f,ml-batch-node-02,AmazonEC2,m6i.4xlarge,,490.00,8.5",
  "arn:aws:ec2:eu-central-1:123456789012:instance/i-0a1b2c3d4e5f,ml-batch-node-02,AmazonEC2,m6i.4xlarge,,110.00,8.5",
  "arn:aws:ec2:eu-central-1:123456789012:instance/i-0987654321ab,prod-checkout-ec2,AmazonEC2,c6i.2xlarge,,275.00,54.0",
  "arn:aws:ec2:eu-central-1:123456789012:volume/vol-attached-01,prod-data-vol,Amazon EBS Volume,gp3,i-0987654321ab,64.00,",
].join("\n");
